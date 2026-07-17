import asyncio
import os
import json
from pathlib import Path
import app.core.config
from app.services.rag import rag_service
from app.services.ai_model import ai_model_service

async def run_rag_tests():
    print("[START] Running upgraded Markdown RAG Pipeline and Classification Tests...")
    
    # 1. Verify Status Endpoint logic
    print("[TEST] Checking initial RAG status...")
    status = rag_service.get_status()
    assert "status" in status
    assert "database_type" in status
    assert "indexed_documents" in status
    print(f"   [Current status]: Type={status['database_type']}, Count={status['indexed_documents_count']}")
    print("[OK] RAG status check passed.")

    # 2. Add fallback mock document chunk manually
    print("[TEST] Seeding mock document into fallback storage...")
    cache_file = Path(rag_service.index_registry_path.parent) / "fallback_chunks.txt"
    mock_chunks = [
        {
            "content": "Metformin hydrochloride is an oral antihyperglycemic drug used in the management of type 2 diabetes. The starting dose is usually 500mg twice daily, taken with meals.",
            "source": "metformin_guidelines.md",
            "heading": "Dosage Information",
            "medicine_name": "Metformin",
            "chunk_number": 0,
            "chunk_id": "metformin_guidelines.md-chunk-0"
        },
        {
            "content": "Amoxicillin is a broad-spectrum penicillin antibiotic used to treat bacterial infections. Complete the full course of treatment to prevent drug resistance.",
            "source": "amoxicillin_info.md",
            "heading": "Primary Uses",
            "medicine_name": "Amoxicillin",
            "chunk_number": 0,
            "chunk_id": "amoxicillin_info.md-chunk-0"
        }
    ]
    cache_file.write_text(json.dumps(mock_chunks), encoding="utf-8")
    
    rag_service._save_indexed_files({
        "metformin_guidelines.md": 123456789.0,
        "amoxicillin_info.md": 123456789.0
    })
    print("[OK] Mock reference documents seeded successfully.")

    # 3. Test Retriever
    print("[TEST] Querying retriever for Metformin dosage information...")
    context = await rag_service.get_similarity_context("metformin dosage and meals", limit=5)
    assert len(context) > 0
    assert context[0]["source"] in ["metformin_guidelines.md", "05_Metformin.md"]
    print(f"   [Retrieved chunk]: Source={context[0]['source']} | Heading='{context[0]['heading']}'")
    print("[OK] Similarity search with score verified.")

    # 4. Test RAG Thresholding on unindexed drugs (e.g. Morphine)
    print("[TEST] Querying retriever for unindexed medicine Morphine (should return empty context)...")
    context_morphine = await rag_service.get_similarity_context("Explain Morphine.", limit=5)
    assert len(context_morphine) == 0
    print("[OK] Similarity score thresholding verified.")

    # 5. Test Intent Classifier
    print("[TEST] Verifying query intent classification...")
    is_morphine_medical = await ai_model_service.is_medical_query("Explain Morphine.")
    print(f"   - 'Explain Morphine.' -> Medical={is_morphine_medical}")
    assert is_morphine_medical is True
    
    is_python_medical = await ai_model_service.is_medical_query("Write a python list comprehension.")
    print(f"   - 'Write a python list comprehension.' -> Medical={is_python_medical}")
    assert is_python_medical is False

    print("[OK] Query classification constraints verified.")
    print("\n[SUCCESS] ALL UPGRADED RAG AND CLASSIFICATION TESTS PASSED SUCCESSFULLY!")

if __name__ == "__main__":
    asyncio.run(run_rag_tests())
