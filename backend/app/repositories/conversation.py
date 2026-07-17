from typing import Optional, List, Dict, Any
from datetime import datetime
from motor.motor_asyncio import AsyncIOMotorDatabase
from app.repositories.mongo_base import MongoBaseRepository

class ConversationRepository(MongoBaseRepository):
    def __init__(self):
        super().__init__("conversations")

    async def get_by_conversation_id(self, db: AsyncIOMotorDatabase, conversation_id: str) -> Optional[Dict[str, Any]]:
        """
        Retrieves conversation history by conversation ID.
        """
        return await self.get_collection(db).find_one({"conversation_id": conversation_id})

    async def get_by_user_id(self, db: AsyncIOMotorDatabase, user_id: str, limit: int = 100) -> List[Dict[str, Any]]:
        """
        Retrieves all conversations for a specific user ID.
        """
        cursor = self.get_collection(db).find({"user_id": str(user_id)}).limit(limit)
        return await cursor.to_list(length=limit)

    async def save_message(
        self, db: AsyncIOMotorDatabase, *, conversation_id: str, user_id: str, message: Dict[str, str]
    ) -> Dict[str, Any]:
        """
        Appends a message or initializes a conversation log.
        """
        now = datetime.utcnow()
        existing = await self.get_by_conversation_id(db, conversation_id)
        
        if not existing:
            doc = {
                "conversation_id": conversation_id,
                "user_id": str(user_id),
                "messages": [message],
                "created_at": now,
                "updated_at": now
            }
            return await self.create(db, obj_in=doc)
        else:
            await self.get_collection(db).update_one(
                {"conversation_id": conversation_id},
                {
                    "$push": {"messages": message},
                    "$set": {"updated_at": now}
                }
            )
            return await self.get_by_conversation_id(db, conversation_id)

conversation_repository = ConversationRepository()
