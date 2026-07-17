from typing import AsyncGenerator, Dict, Any
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jose import jwt, JWTError
from motor.motor_asyncio import AsyncIOMotorDatabase
from app.core.config import settings
from app.core.database import get_db_session
from app.core.security import ALGORITHM
from app.repositories.user import user_repository
from app.schemas.user import TokenPayload

oauth2_scheme = OAuth2PasswordBearer(
    tokenUrl=f"{settings.API_V1_STR}/auth/login-oauth"
)

async def get_db() -> AsyncGenerator[AsyncIOMotorDatabase, None]:
    async for session in get_db_session():
        yield session

async def get_current_user(
    db: AsyncIOMotorDatabase = Depends(get_db),
    token: str = Depends(oauth2_scheme)
) -> Dict[str, Any]:
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[ALGORITHM])
        username_or_id: str = payload.get("sub")
        if username_or_id is None:
            raise credentials_exception
        token_payload = TokenPayload(sub=username_or_id)
    except JWTError:
        raise credentials_exception
        
    # Get user by id string, or fallback to username string
    user = await user_repository.get(db, id=token_payload.sub)
    if user is None:
        user = await user_repository.get_by_username(db, token_payload.sub)
        
    if user is None:
        raise credentials_exception
    return user
