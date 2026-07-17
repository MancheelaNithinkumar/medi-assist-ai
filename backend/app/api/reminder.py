from typing import List, Optional, Dict, Any
from datetime import date, datetime
from fastapi import APIRouter, Depends, HTTPException, status
from motor.motor_asyncio import AsyncIOMotorDatabase
from app.api.deps import get_db, get_current_user
from app.schemas.reminder import ReminderLogResponse, ReminderStatusUpdate
from app.repositories.reminder import reminder_repository
from app.services.scheduler import process_reminders_for_slot

router = APIRouter(prefix="/reminders", tags=["reminders"])

@router.get("/history", response_model=List[ReminderLogResponse])
async def get_reminder_history(
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    status: Optional[str] = None,
    skip: int = 0,
    limit: int = 100,
    current_user: Dict[str, Any] = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    return await reminder_repository.get_history(
        db,
        user_id=current_user.id,
        start_date=start_date,
        end_date=end_date,
        status=status,
        skip=skip,
        limit=limit
    )

@router.get("/pending-notifications", response_model=List[ReminderLogResponse])
async def get_pending_notifications(
    current_user: Dict[str, Any] = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    return await reminder_repository.get_pending_notifications(db, user_id=current_user.id)

@router.post("/pending-notifications/{id}/ack")
async def acknowledge_notification(
    id: str,
    current_user: Dict[str, Any] = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    reminder = await reminder_repository.get(db, id=id)
    if not reminder or reminder.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Reminder not found or unauthorized"
        )
    
    # Mark as notification sent/acknowledged via Mongo repository update
    await reminder_repository.update(db, id=id, obj_in={"notification_sent": True})
    return {"message": "Notification acknowledged"}

@router.get("/{id}", response_model=ReminderLogResponse)
async def get_reminder_details(
    id: str,
    current_user: Dict[str, Any] = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    reminder = await reminder_repository.get_detailed(db, id=id, user_id=current_user.id)
    if not reminder:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Reminder log not found or unauthorized"
        )
    return reminder

@router.post("/{id}/status", response_model=ReminderLogResponse)
async def update_reminder_status(
    id: str,
    payload: ReminderStatusUpdate,
    current_user: Dict[str, Any] = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    reminder = await reminder_repository.get_detailed(db, id=id, user_id=current_user.id)
    if not reminder:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Reminder log not found or unauthorized"
        )
    
    # Update status fields in MongoDB
    updated = await reminder_repository.update(db, id=id, obj_in={
        "status": payload.status,
        "status_updated_at": datetime.now()
    })
    
    # Re-fetch detailed to ensure medicine object is embedded in response
    return await reminder_repository.get_detailed(db, id=id, user_id=current_user.id)

@router.post("/trigger-check")
async def trigger_manual_check(
    slot: str,
    current_user: Dict[str, Any] = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    """
    Test endpoint to manually trigger medication checks for a slot (Morning, Afternoon, Night)
    and create reminder dispatches immediately for testing.
    """
    if slot not in ["Morning", "Afternoon", "Night"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Slot must be one of Morning, Afternoon, Night"
        )
    
    await process_reminders_for_slot(db, target_date=date.today(), slot=slot)
    return {"status": "success", "message": f"Manually triggered checklist execution for {slot}"}
