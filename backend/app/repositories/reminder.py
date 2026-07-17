from typing import List, Optional, Dict, Any
from datetime import date, datetime
from motor.motor_asyncio import AsyncIOMotorDatabase
from bson import ObjectId
from app.repositories.mongo_base import MongoBaseRepository, MongoDoc

class ReminderRepository(MongoBaseRepository):
    def __init__(self):
        super().__init__("reminder_logs")

    async def create(self, db: AsyncIOMotorDatabase, *, obj_in: Dict[str, Any]) -> MongoDoc:
        data = dict(obj_in)
        # Standardize dates
        if "scheduled_date" in data and isinstance(data["scheduled_date"], date) and not isinstance(data["scheduled_date"], datetime):
            data["scheduled_date"] = datetime.combine(data["scheduled_date"], datetime.min.time())
        # Standardize foreign IDs as strings
        if "user_id" in data:
            data["user_id"] = str(data["user_id"])
        if "medicine_id" in data:
            data["medicine_id"] = str(data["medicine_id"])
        return await super().create(db, obj_in=data)

    async def _populate_medicine(self, db: AsyncIOMotorDatabase, doc: Optional[Dict[str, Any]]) -> Optional[MongoDoc]:
        if not doc:
            return None
        wrapped_doc = MongoDoc(doc)
        med_id = wrapped_doc.get("medicine_id")
        if med_id:
            from app.repositories.medicine import medicine_repository
            wrapped_doc["medicine"] = await medicine_repository.get(db, str(med_id))
        return wrapped_doc

    async def _populate_medicines(self, db: AsyncIOMotorDatabase, docs: List[Dict[str, Any]]) -> List[MongoDoc]:
        from app.repositories.medicine import medicine_repository
        wrapped_list = []
        for doc in docs:
            wrapped_doc = MongoDoc(doc)
            med_id = wrapped_doc.get("medicine_id")
            if med_id:
                wrapped_doc["medicine"] = await medicine_repository.get(db, str(med_id))
            wrapped_list.append(wrapped_doc)
        return wrapped_list

    async def get_detailed(self, db: AsyncIOMotorDatabase, *, id: str, user_id: str) -> Optional[MongoDoc]:
        """
        Retrieves a detailed reminder log populated with medicine details.
        """
        if not id or not ObjectId.is_valid(id):
            return None
        log = await self.get_collection(db).find_one({
            "_id": ObjectId(id),
            "user_id": str(user_id)
        })
        return await self._populate_medicine(db, log)

    async def get_history(
        self, db: AsyncIOMotorDatabase, *, user_id: str, start_date: Optional[date] = None, 
        end_date: Optional[date] = None, status: Optional[str] = None, 
        skip: int = 0, limit: int = 100
    ) -> List[MongoDoc]:
        """
        Retrieves logs sorted by scheduled date.
        """
        query = {"user_id": str(user_id)}
        
        if start_date or end_date:
            date_query = {}
            if start_date:
                date_query["$gte"] = datetime.combine(start_date, datetime.min.time())
            if end_date:
                date_query["$lte"] = datetime.combine(end_date, datetime.min.time())
            query["scheduled_date"] = date_query
            
        if status:
            query["status"] = status
            
        cursor = self.get_collection(db).find(query).sort([
            ("scheduled_date", -1),
            ("created_at", -1)
        ]).skip(skip).limit(limit)
        
        docs = await cursor.to_list(length=limit)
        return await self._populate_medicines(db, docs)

    async def get_pending_notifications(self, db: AsyncIOMotorDatabase, *, user_id: str) -> List[MongoDoc]:
        """
        Finds pending notification alerts.
        """
        query = {
            "user_id": str(user_id),
            "status": "Sent",
            "notification_sent": False
        }
        cursor = self.get_collection(db).find(query)
        docs = await cursor.to_list(length=None)
        return await self._populate_medicines(db, docs)

    async def check_exists(
        self, db: AsyncIOMotorDatabase, *, user_id: str, medicine_id: str, scheduled_date: date, time_slot: str
    ) -> bool:
        """
        Checks if a scheduled log exists for date and slot.
        """
        ref_dt = datetime.combine(scheduled_date, datetime.min.time())
        query = {
            "user_id": str(user_id),
            "medicine_id": str(medicine_id),
            "scheduled_date": ref_dt,
            "time_slot": time_slot
        }
        count = await self.get_collection(db).count_documents(query)
        return count > 0

reminder_repository = ReminderRepository()
