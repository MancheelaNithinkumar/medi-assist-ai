from typing import Optional
from motor.motor_asyncio import AsyncIOMotorDatabase
from app.repositories.mongo_base import MongoBaseRepository, MongoDoc

class UserRepository(MongoBaseRepository):
    def __init__(self):
        super().__init__("users")

    async def get_by_username(self, db: AsyncIOMotorDatabase, username: str) -> Optional[MongoDoc]:
        """
        Retrieves a user by username from MongoDB.
        """
        doc = await self.get_collection(db).find_one({"username": username})
        return self._wrap(doc)

    async def get_by_email(self, db: AsyncIOMotorDatabase, email: str) -> Optional[MongoDoc]:
        """
        Retrieves a user by email from MongoDB.
        """
        doc = await self.get_collection(db).find_one({"email": email})
        return self._wrap(doc)

user_repository = UserRepository()
