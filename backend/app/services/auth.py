from typing import Optional
from motor.motor_asyncio import AsyncIOMotorDatabase
from app.repositories.user import user_repository
from app.schemas.user import UserCreate
from app.core.security import get_password_hash, verify_password
from app.repositories.mongo_base import MongoDoc
from fastapi import HTTPException, status

class AuthService:
    async def register_user(self, db: AsyncIOMotorDatabase, user_in: UserCreate) -> MongoDoc:
        """
        Registers a new user inside the MongoDB users collection.
        """
        # Check if username exists
        existing_username = await user_repository.get_by_username(db, user_in.username)
        if existing_username:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Username already registered"
            )
        
        # Check if email exists
        existing_email = await user_repository.get_by_email(db, user_in.email)
        if existing_email:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email already registered"
            )
        
        # Create user dict
        user_data = {
            "username": user_in.username,
            "email": user_in.email,
            "hashed_password": get_password_hash(user_in.password),
            "is_active": True
        }
        
        return await user_repository.create(db, obj_in=user_data)

    async def authenticate_user(
        self, db: AsyncIOMotorDatabase, username_or_email: str, password: str
    ) -> Optional[MongoDoc]:
        """
        Verifies login credentials.
        """
        # Try fetching by username first, then email
        user = await user_repository.get_by_username(db, username_or_email)
        if not user:
            user = await user_repository.get_by_email(db, username_or_email)
        
        if not user:
            return None
        
        if not verify_password(password, user.hashed_password):
            return None
            
        return user

print("[AUTH] User auth service configured with MongoDB context.")
auth_service = AuthService()
