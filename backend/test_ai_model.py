import asyncio
import app.core.config
from app.services.ai_model import ai_model_service

async def run_ai_tests():
    print("[START] Running AI Model Service Tests...")
    
    # 1. Test query classification
    print("[TEST] Testing topic constraints...")
    valid_q = "What are the common side effects of Ibuprofen?"
    invalid_q = "Write a Python quicksort program."
    
    assert ai_model_service.is_medical_query(valid_q) is True
    assert ai_model_service.is_medical_query(invalid_q) is False
    print("[OK] Clinical query classification passed.")
    
    # 2. Test response validation refusal stream
    print("[TEST] Testing prompt classification block streaming...")
    tokens = []
    async for token in ai_model_service.stream_chat_completion(invalid_q, [], []):
        tokens.append(token)
    full_response = "".join(tokens)
    print(f"   [Refusal response generated]: '{full_response}'")
    assert "specialized MediAssist AI Assistant" in full_response
    print("[OK] Refusal stream verified.")

    # 3. Test mock response stream for medical prompts
    print("[TEST] Testing mock completion streams...")
    tokens_med = []
    async for token in ai_model_service.stream_chat_completion(valid_q, [], []):
        tokens_med.append(token)
    med_response = "".join(tokens_med)
    print(f"   [Medical response generated]: '{med_response[:100]}...'")
    assert len(med_response) > 50
    print("[OK] Mock completion stream verified.")
    
    # 4. Test paracetamol fallback response specifically
    print("[TEST] Testing paracetamol fallback response...")
    tokens_para = []
    async for token in ai_model_service.stream_chat_completion("what is paracetamol tablet", [], []):
        tokens_para.append(token)
    para_response = "".join(tokens_para)
    print(f"   [Paracetamol response generated]: '{para_response[:100]}...'")
    assert len(para_response) > 20
    assert "paracetamol" in para_response.lower() or "acetaminophen" in para_response.lower()
    print("[OK] Paracetamol fallback response verified.")
    
    print("\n[SUCCESS] ALL AI MODEL SERVICE TESTS PASSED SUCCESSFULLY!")

if __name__ == "__main__":
    asyncio.run(run_ai_tests())
