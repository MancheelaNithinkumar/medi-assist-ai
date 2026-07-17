from fastapi import APIRouter
from app.api import auth, medicine, dashboard, reminder, ai, rag

api_router = APIRouter()

api_router.include_router(auth.router)
api_router.include_router(medicine.router)
api_router.include_router(dashboard.router)
api_router.include_router(reminder.router)
api_router.include_router(ai.router)
api_router.include_router(rag.router)
