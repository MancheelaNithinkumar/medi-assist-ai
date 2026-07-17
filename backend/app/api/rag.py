from fastapi import APIRouter, Depends, HTTPException
from typing import Dict, Any
from app.api.deps import get_current_user
from app.services.rag import rag_service

router = APIRouter(prefix="/rag", tags=["rag"])

@router.post("/ingest")
async def ingest_reference_documents(
    current_user: Dict[str, Any] = Depends(get_current_user)
):
    """
    Scans the data/documents folder, checks for duplicate/new PDFs,
    and updates vector index embeddings.
    """
    result = await rag_service.ingest_documents()
    if result["status"] == "error":
        raise HTTPException(status_code=500, detail=result["message"])
    return result

@router.get("/status")
async def get_rag_health_status(
    current_user: Dict[str, Any] = Depends(get_current_user)
):
    """
    Returns statistics and index registration status.
    """
    return rag_service.get_status()
