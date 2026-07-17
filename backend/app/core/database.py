from typing import AsyncGenerator
from motor.motor_asyncio import AsyncIOMotorDatabase
from app.database.mongodb import db_manager

# Backwards compatible mapping to prevent breaking other dependencies
async def get_db_session() -> AsyncGenerator[AsyncIOMotorDatabase, None]:
    """
    Exposes the persistent MongoDB connection pool context dynamically.
    """
    if db_manager.db is None:
        db_manager.connect()
    yield db_manager.db
