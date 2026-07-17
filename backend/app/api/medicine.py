from typing import List, Optional, Dict, Any
from fastapi import APIRouter, Depends, status
from motor.motor_asyncio import AsyncIOMotorDatabase
from app.api.deps import get_db, get_current_user
from app.schemas.medicine import MedicineCreate, MedicineUpdate, MedicineResponse
from app.services.medicine import medicine_service

router = APIRouter(prefix="/medicines", tags=["medicines"])

@router.get("", response_model=List[MedicineResponse])
async def list_medicines(
    search: Optional[str] = None,
    skip: int = 0,
    limit: int = 100,
    current_user: Dict[str, Any] = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    return await medicine_service.get_medicines(
        db, user_id=current_user.id, search=search, skip=skip, limit=limit
    )

@router.post("", response_model=MedicineResponse, status_code=status.HTTP_201_CREATED)
async def create_medicine(
    payload: MedicineCreate,
    current_user: Dict[str, Any] = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    return await medicine_service.create_medicine(
        db, user_id=current_user.id, obj_in=payload
    )

@router.get("/{id}", response_model=MedicineResponse)
async def get_medicine(
    id: str,
    current_user: Dict[str, Any] = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    return await medicine_service.get_medicine_by_id(
        db, user_id=current_user.id, id=id
    )

@router.put("/{id}", response_model=MedicineResponse)
async def update_medicine(
    id: str,
    payload: MedicineUpdate,
    current_user: Dict[str, Any] = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    return await medicine_service.update_medicine(
        db, user_id=current_user.id, id=id, obj_in=payload
    )

@router.delete("/{id}", response_model=MedicineResponse)
async def delete_medicine(
    id: str,
    current_user: Dict[str, Any] = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    return await medicine_service.delete_medicine(
        db, user_id=current_user.id, id=id
    )
