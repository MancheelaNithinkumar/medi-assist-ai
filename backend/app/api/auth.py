from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from motor.motor_asyncio import AsyncIOMotorDatabase
from app.api.deps import get_db, get_current_user
from app.schemas.user import UserCreate, UserResponse, Token
from app.services.auth import auth_service
from app.core.security import create_access_token
from pydantic import BaseModel
from typing import Dict, Any

router = APIRouter(prefix="/auth", tags=["auth"])

class LoginRequest(BaseModel):
    username_or_email: str
    password: str

@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
async def register(user_in: UserCreate, db: AsyncIOMotorDatabase = Depends(get_db)):
    return await auth_service.register_user(db, user_in)

@router.post("/login", response_model=Token)
async def login_json(payload: LoginRequest, db: AsyncIOMotorDatabase = Depends(get_db)):
    user = await auth_service.authenticate_user(
        db, username_or_email=payload.username_or_email, password=payload.password
    )
    if not user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Incorrect username/email or password"
        )
    
    # User Response
    user_response = UserResponse.model_validate(user)
    access_token = create_access_token(subject=user.id)
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user_response
    }

# Standard OAuth2 route for Swagger UI compatibility
@router.post("/login-oauth", response_model=Token)
async def login_oauth(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: AsyncIOMotorDatabase = Depends(get_db)
):
    user = await auth_service.authenticate_user(
        db, username_or_email=form_data.username, password=form_data.password
    )
    if not user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Incorrect username or password"
        )
        
    user_response = UserResponse.model_validate(user)
    access_token = create_access_token(subject=user.id)
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user_response
    }

@router.get("/me", response_model=UserResponse)
async def read_users_me(current_user: Dict[str, Any] = Depends(get_current_user)):
    return current_user
