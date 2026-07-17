from typing import List, Optional, Dict, Any
from datetime import date
from motor.motor_asyncio import AsyncIOMotorDatabase
from app.repositories.medicine import medicine_repository
from app.repositories.mongo_base import MongoDoc
from app.schemas.medicine import MedicineCreate, MedicineUpdate
from fastapi import HTTPException, status

class MedicineService:
    async def get_medicines(
        self, db: AsyncIOMotorDatabase, *, user_id: str, search: Optional[str] = None, skip: int = 0, limit: int = 100
    ) -> List[MongoDoc]:
        """
        Retrieves medicines from MongoDB.
        """
        return await medicine_repository.get_by_user(db, user_id=str(user_id), search=search, skip=skip, limit=limit)

    async def get_medicine_by_id(self, db: AsyncIOMotorDatabase, *, user_id: str, id: str) -> MongoDoc:
        """
        Retrieves a medicine record by ID and scopes it to the user.
        """
        medicine = await medicine_repository.get_by_user_and_id(db, user_id=str(user_id), id=str(id))
        if not medicine:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Medicine not found or access denied"
            )
        return medicine

    async def create_medicine(self, db: AsyncIOMotorDatabase, *, user_id: str, obj_in: MedicineCreate) -> MongoDoc:
        """
        Registers a new medication under a user profile in MongoDB.
        """
        data = obj_in.model_dump()
        data["user_id"] = str(user_id)
        return await medicine_repository.create(db, obj_in=data)

    async def update_medicine(
        self, db: AsyncIOMotorDatabase, *, user_id: str, id: str, obj_in: MedicineUpdate
    ) -> MongoDoc:
        """
        Updates a medication's details in MongoDB.
        """
        # Ensure it exists and belongs to the user
        await self.get_medicine_by_id(db, user_id=str(user_id), id=str(id))
        update_data = obj_in.model_dump(exclude_unset=True)
        updated = await medicine_repository.update(db, id=str(id), obj_in=update_data)
        if not updated:
             raise HTTPException(
                 status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                 detail="Could not update medication record"
             )
        return updated

    async def delete_medicine(self, db: AsyncIOMotorDatabase, *, user_id: str, id: str) -> MongoDoc:
        """
        Deletes a medication record from MongoDB.
        """
        medicine = await self.get_medicine_by_id(db, user_id=str(user_id), id=str(id))
        await medicine_repository.remove(db, id=str(id))
        return medicine

    async def get_today_medicines(self, db: AsyncIOMotorDatabase, *, user_id: str, ref_date: date) -> List[MongoDoc]:
        """
        Calculates today's active medicines for a user.
        """
        return await medicine_repository.get_active_by_user(db, user_id=str(user_id), reference_date=ref_date)

print("[MEDICINE] Medicine service configured with MongoDB context.")
medicine_service = MedicineService()
