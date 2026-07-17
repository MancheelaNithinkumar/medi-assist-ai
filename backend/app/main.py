from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.api.router import api_router
from app.database.mongodb import db_manager
from app.services.scheduler import start_scheduler, stop_scheduler
from app.services.rag import rag_service

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Establish MongoDB connection and configure collection indexes
    db_manager.connect()
    await db_manager.create_indexes()
    
    # Start APScheduler background engine
    start_scheduler()
    
    # Automatically ingest reference documents if new or modified
    try:
        await rag_service.ingest_documents()
    except Exception as e:
        print(f"[RAG STARTUP WARNING] Automatic ingestion failed: {e}")
    
    yield
    
    # Stop APScheduler background engine
    stop_scheduler()
    db_manager.close()

app = FastAPI(
    title=settings.PROJECT_NAME,
    lifespan=lifespan,
    openapi_url=f"{settings.API_V1_STR}/openapi.json"
)

# Apply CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.BACKEND_CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Attach API endpoints
app.include_router(api_router, prefix=settings.API_V1_STR)

@app.get("/")
async def root():
    return {
        "message": f"Welcome to {settings.PROJECT_NAME} API Server",
        "docs_url": "/docs",
        "status": "online"
    }
