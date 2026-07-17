from typing import List, Optional, Dict, Any
from motor.motor_asyncio import AsyncIOMotorDatabase
from bson import ObjectId
from datetime import datetime

class MongoDoc(dict):
    """
    Stunning wrapper enabling both dict access (doc['key']) and attribute dot-access (doc.key).
    Safeguards backwards-compatibility with SQLAlchemy models.
    """
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        if "_id" in self:
            self["id"] = str(self["_id"])

    def __getattr__(self, name: str) -> Any:
        if name in self:
            return self[name]
        if name == "id" and "_id" in self:
            return str(self["_id"])
        raise AttributeError(f"'MongoDoc' has no attribute '{name}'")

    def __setattr__(self, name: str, value: Any) -> None:
        self[name] = value

class MongoBaseRepository:
    def __init__(self, collection_name: str):
        self.collection_name = collection_name

    def get_collection(self, db: AsyncIOMotorDatabase):
        return db[self.collection_name]

    def _wrap(self, doc: Optional[Dict[str, Any]]) -> Optional[MongoDoc]:
        if doc is None:
            return None
        return MongoDoc(doc)

    def _wrap_multi(self, docs: List[Dict[str, Any]]) -> List[MongoDoc]:
        return [MongoDoc(d) for d in docs]

    async def get(self, db: AsyncIOMotorDatabase, id: str) -> Optional[MongoDoc]:
        """
        Retrieves a document by string ObjectId.
        """
        if not id or not ObjectId.is_valid(id):
            return None
        doc = await self.get_collection(db).find_one({"_id": ObjectId(id)})
        return self._wrap(doc)

    async def get_multi(
        self, db: AsyncIOMotorDatabase, *, skip: int = 0, limit: int = 100
    ) -> List[MongoDoc]:
        """
        Retrieves a slice list of documents.
        """
        cursor = self.get_collection(db).find().skip(skip).limit(limit)
        docs = await cursor.to_list(length=limit)
        return self._wrap_multi(docs)

    async def create(self, db: AsyncIOMotorDatabase, *, obj_in: Dict[str, Any]) -> MongoDoc:
        """
        Creates a new document, automatically timestamping it.
        """
        data = dict(obj_in)
        # Ensure timestamp properties
        now = datetime.utcnow()
        if "created_at" not in data:
            data["created_at"] = now
        if "updated_at" not in data:
            data["updated_at"] = now

        result = await self.get_collection(db).insert_one(data)
        data["_id"] = result.inserted_id
        return self._wrap(data)

    async def update(
        self, db: AsyncIOMotorDatabase, *, id: str, obj_in: Dict[str, Any]
    ) -> Optional[MongoDoc]:
        """
        Updates fields of a document.
        """
        if not id or not ObjectId.is_valid(id):
            return None
            
        data = dict(obj_in)
        data.pop("_id", None)
        data["updated_at"] = datetime.utcnow()

        await self.get_collection(db).update_one(
            {"_id": ObjectId(id)},
            {"$set": data}
        )
        return await self.get(db, id)

    async def remove(self, db: AsyncIOMotorDatabase, *, id: str) -> bool:
        """
        Deletes a document by ID.
        """
        if not id or not ObjectId.is_valid(id):
            return False
        result = await self.get_collection(db).delete_one({"_id": ObjectId(id)})
        return result.deleted_count > 0
