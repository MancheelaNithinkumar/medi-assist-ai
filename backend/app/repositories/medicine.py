from typing import List, Optional, Dict, Any
from datetime import date, datetime
from motor.motor_asyncio import AsyncIOMotorDatabase
from bson import ObjectId
from app.repositories.mongo_base import MongoBaseRepository, MongoDoc

class MedicineRepository(MongoBaseRepository):
    def __init__(self):
        super().__init__("medicines")

    def _prepare_dates(self, data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Converts python date objects into datetime objects to support native MongoDB dates.
        """
        res = dict(data)
        for k, v in res.items():
            if isinstance(v, date) and not isinstance(v, datetime):
                res[k] = datetime.combine(v, datetime.min.time())
        return res

    async def create(self, db: AsyncIOMotorDatabase, *, obj_in: Dict[str, Any]) -> MongoDoc:
        prepared = self._prepare_dates(obj_in)
        if "user_id" in prepared:
            prepared["user_id"] = str(prepared["user_id"])
        return await super().create(db, obj_in=prepared)

    async def update(
        self, db: AsyncIOMotorDatabase, *, id: str, obj_in: Dict[str, Any]
    ) -> Optional[MongoDoc]:
        prepared = self._prepare_dates(obj_in)
        if "user_id" in prepared:
            prepared["user_id"] = str(prepared["user_id"])
        return await super().update(db, id=id, obj_in=prepared)

    async def get_by_user(
        self, db: AsyncIOMotorDatabase, *, user_id: str, search: Optional[str] = None, skip: int = 0, limit: int = 100
    ) -> List[MongoDoc]:
        """
        Retrieves all medicines for a user, optionally filtering by regex search query.
        """
        query = {"user_id": str(user_id)}
        if search:
            search_pattern = {"$regex": search, "$options": "i"}
            query["$or"] = [
                {"name": search_pattern},
                {"generic_name": search_pattern},
                {"notes": search_pattern}
            ]
        
        cursor = self.get_collection(db).find(query).sort("name", 1).skip(skip).limit(limit)
        docs = await cursor.to_list(length=limit)
        return self._wrap_multi(docs)

    async def get_by_user_and_id(self, db: AsyncIOMotorDatabase, *, user_id: str, id: str) -> Optional[MongoDoc]:
        """
        Retrieves a single medication scoped to the user.
        """
        if not id or not ObjectId.is_valid(id):
            return None
        doc = await self.get_collection(db).find_one({
            "_id": ObjectId(id),
            "user_id": str(user_id)
        })
        return self._wrap(doc)

    async def get_active_by_user(self, db: AsyncIOMotorDatabase, *, user_id: str, reference_date: date) -> List[MongoDoc]:
        """
        Finds active medications for schedule auditing.
        """
        ref_dt = datetime.combine(reference_date, datetime.min.time())
        query = {
            "user_id": str(user_id),
            "start_date": {"$lte": ref_dt},
            "$or": [
                {"end_date": None},
                {"end_date": {"$gte": ref_dt}}
            ]
        }
        cursor = self.get_collection(db).find(query)
        docs = await cursor.to_list(length=None)
        return self._wrap_multi(docs)

medicine_repository = MedicineRepository()
