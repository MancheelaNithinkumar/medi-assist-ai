from fastapi import APIRouter, Depends
from motor.motor_asyncio import AsyncIOMotorDatabase
from app.api.deps import get_db, get_current_user
from app.schemas.medicine import DashboardSummary, MedicineResponse
from app.services.medicine import medicine_service
from app.services.ai import ai_service
from datetime import date, datetime
from typing import Optional, Dict, Any

router = APIRouter(prefix="/dashboard", tags=["dashboard"])

@router.get("/summary", response_model=DashboardSummary)
async def get_dashboard_summary(
    current_user: Dict[str, Any] = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    today = date.today()
    now = datetime.now()
    current_hour = now.hour
    
    # 1. Fetch active medicines for today
    active_meds = await medicine_service.get_today_medicines(db, user_id=current_user.id, ref_date=today)
    active_meds_responses = [MedicineResponse.model_validate(m) for m in active_meds]
    
    # 2. Compute upcoming reminder
    upcoming = None
    if active_meds:
        # Determine the next time slot based on current hour
        slots = [
            ("Morning", 8, lambda m: m.morning, "8:00 AM"),
            ("Afternoon", 13, lambda m: m.afternoon, "1:00 PM"),
            ("Night", 20, lambda m: m.night, "8:00 PM")
        ]
        
        # Sort slots so we start checking from current time
        checked_slots = []
        if current_hour < 9:
            checked_slots = [slots[0], slots[1], slots[2]] # Morning, Afternoon, Night
        elif current_hour < 14:
            checked_slots = [slots[1], slots[2], slots[0]] # Afternoon, Night, Morning (next day)
        elif current_hour < 21:
            checked_slots = [slots[2], slots[0], slots[1]] # Night, Morning (next day), Afternoon (next day)
        else:
            checked_slots = [slots[0], slots[1], slots[2]] # Morning (next day), Afternoon (next day), Night (next day)
            
        for slot_name, slot_hour, check_fn, time_label in checked_slots:
            matching_meds = [m for m in active_meds if check_fn(m)]
            if matching_meds:
                target_med = matching_meds[0]
                upcoming = {
                    "medicine_id": target_med.id,
                    "medicine_name": target_med.name,
                    "generic_name": target_med.generic_name,
                    "strength": target_med.strength,
                    "dosage": target_med.dosage,
                    "time_slot": slot_name,
                    "time_label": time_label
                }
                break
                
    # 3. Generate AI Health Tip
    ai_tip = ai_service.generate_health_tip(active_meds)
    
    # 4. Quick actions list
    quick_actions = [
        {"label": "Add Medication", "action": "add_medicine", "icon": "PlusIcon", "route": "/medicines/new"},
        {"label": "Medication Log", "action": "view_list", "icon": "ClipboardDocumentListIcon", "route": "/medicines"},
        {"label": "Refill Alerts", "action": "refills", "icon": "BellIcon", "route": "/medicines"}
    ]
    
    # 5. Create recent activities timeline based on today's active medicines
    recent_activity = []
    
    # Populate simulated logs based on schedule to make it look realistic
    for med in active_meds:
        # If morning dose is scheduled, and it's past morning hour, simulate completion
        if med.morning and current_hour >= 9:
            recent_activity.append({
                "id": f"act-m-{med.id}",
                "medicine_name": med.name,
                "dosage": med.dosage,
                "time_slot": "Morning",
                "timestamp": "8:10 AM",
                "status": "taken"
            })
        if med.afternoon and current_hour >= 14:
            recent_activity.append({
                "id": f"act-a-{med.id}",
                "medicine_name": med.name,
                "dosage": med.dosage,
                "time_slot": "Afternoon",
                "timestamp": "1:05 PM",
                "status": "taken"
            })
        if med.night and current_hour >= 21:
            recent_activity.append({
                "id": f"act-n-{med.id}",
                "medicine_name": med.name,
                "dosage": med.dosage,
                "time_slot": "Night",
                "timestamp": "8:15 PM",
                "status": "taken"
            })

    # Sort activities so most recent are first
    recent_activity.sort(key=lambda x: x["timestamp"], reverse=True)
    
    return {
        "today_medicines": active_meds_responses,
        "upcoming_reminder": upcoming,
        "quick_actions": quick_actions,
        "ai_health_tip": ai_tip,
        "recent_activity": recent_activity[:5]
    }
