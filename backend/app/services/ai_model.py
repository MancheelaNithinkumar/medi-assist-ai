import asyncio
import time
import re
from typing import AsyncGenerator, List, Dict, Any
from app.core.ai_config import ai_config
from app.services.ollama import ollama_service

# Strict clinical guidance system instructions reinforcing RAG context constraints
SYSTEM_INSTRUCTION = (
    "You are a dedicated MediAssist AI Clinical Assistant. Your knowledge is strictly limited to "
    "medications, pharmacology, dosage guidelines, drug interactions, food/lifestyle interactions, "
    "healthcare routine advice, and general physical wellness.\n"
    "CRITICAL RAG CONSTRAINT: Answer the user's question ONLY using the provided retrieved context. "
    "Do not extrapolate, assume, or use external knowledge.\n"
    "If the retrieved context does not contain information answering the user's question, or if it "
    "is about completely different medicines than the one requested, you must respond with exactly: "
    "'I couldn't find information about this medicine in the current MediAssist knowledge base.'\n"
    "CRITICAL CONSTRAINT: You must only answer questions related to medicine, healthcare, prescriptions, "
    "symptoms, or wellness. If the user asks about coding, math, general history, fiction, or any other "
    "non-healthcare topics, you must politely refuse by saying: "
    "'I am a specialized MediAssist AI Assistant focused exclusively on medicines, prescriptions, and healthcare. "
    "I cannot answer queries unrelated to these topics.'"
)

# Standard medical keywords to scan prompts
MEDICAL_KEYWORDS = [
    "medicine", "drug", "pill", "tablet", "capsule", "dosage", "side effect", "interaction", "food", "take",
    "doctor", "prescribe", "treatment", "health", "symptom", "pain", "illness", "clinical", "pharmacy", "refill",
    "statin", "lisinopril", "amoxicillin", "metformin", "ibuprofen", "advil", "insulin", "blood pressure", "glucose",
    "disease", "antibiotic", "headache", "fever", "cough", "allergy", "vitamin", "dose", "routine", "medical"
]

# Medicine suffix patterns (matches Morphine, Cetirizine, Paracetamol, etc.)
MEDICINE_SUFFIX_PAT = re.compile(
    r'\b\w+(?:ine|in|ol|pam|lam|sartan|statin|cillin|mycin|cycline|prazole|fenac|profen)\b',
    re.IGNORECASE
)

class AIModelService:
    async def is_medical_query(self, query: str) -> bool:
        """
        Determines whether the query is medical or healthcare related.
        Combines fast keyword/suffix heuristics with an LLM classification fallback.
        """
        query_lower = query.lower()
        
        # 1. Fast Keyword Match
        if any(keyword in query_lower for keyword in MEDICAL_KEYWORDS):
            return True
            
        # 2. Suffix regex matching for pharmaceutical terms
        if MEDICINE_SUFFIX_PAT.search(query_lower):
            return True

        # 3. LLM fallback classification for unknown medicine names or clinical terms
        system_instruction = (
            "You are a strict query classification system. Classify the user's input as either 'medical' or 'non-medical'.\n"
            "- 'medical': queries about medicine names, drugs, health advice, symptoms, wellness, pharmacology, prescriptions, clinical care.\n"
            "- 'non-medical': queries about programming, math, sports, history, jokes, politics, creative writing, or general trivia.\n"
            "Respond with exactly one word: 'medical' or 'non-medical'. Do not think or reasoning first."
        )
        try:
            response = await ollama_service.generate_response(
                model=ai_config.active_model_name,
                messages=[
                    {"role": "system", "content": system_instruction},
                    {"role": "user", "content": f"User query: '{query}'"}
                ],
                options={"temperature": 0.0, "num_predict": 15}
            )
            result_content = response.get("content", "").strip().lower()
            result_thinking = response.get("thinking", "").strip().lower()
            
            # Check both main content and reasoning/thinking fields (for reasoning models)
            if "non-medical" in result_content or "non-medical" in result_thinking:
                return False
            if "medical" in result_content or "medical" in result_thinking:
                return True
                
            return False
        except Exception as e:
            print(f"[CLASSIFICATION WARNING] LLM classification failed: {e}. Defaulting to false.")
            return False

    async def stream_chat_completion(
        self, prompt: str, history: List[Dict[str, str]], context_chunks: List[Dict[str, Any]] = None
    ) -> AsyncGenerator[str, None]:
        """
        Streams AI completions after building context-reinforced prompt inputs.
        """
        # 1. Enforce medical query constraint using the new classification logic
        is_medical = await self.is_medical_query(prompt)
        if not is_medical:
            refusal = (
                "I am a specialized MediAssist AI Assistant focused exclusively on medicines, "
                "prescriptions, and healthcare. I cannot answer queries unrelated to these topics."
            )
            for word in refusal.split(" "):
                yield word + " "
                await asyncio.sleep(0.04)
            return

        # 2. If the query is medical but no context is available, fail immediately with custom message
        if not context_chunks:
            refusal = "I couldn't find information about this medicine in the current MediAssist knowledge base."
            for word in refusal.split(" "):
                yield word + " "
                await asyncio.sleep(0.04)
            return

        # 3. Build RAG prompt reinforcement
        context_str = ""
        context_str = "\n\nRetrieved context from reference medical documents:\n"
        for i, chunk in enumerate(context_chunks):
            context_str += f"[{i+1}] (Source: {chunk['source']}, Heading: {chunk['heading']}):\n{chunk['content']}\n\n"
        
        user_reinforced_content = (
            f"Context: {context_str}\n"
            f"User Question: {prompt}\n\n"
            f"Instruction: Answer the user's question ONLY using the provided retrieved context. "
            f"If the information is not contained in the context (or is about completely different medicines), "
            f"state exactly: 'I couldn't find information about this medicine in the current MediAssist knowledge base.' "
            f"Do not use external knowledge or fabricate an answer."
        )

        # 4. Assemble message payload
        messages = [{"role": "system", "content": SYSTEM_INSTRUCTION}]
        # Append simplified history
        for msg in history:
            messages.append({"role": msg["role"], "content": msg["content"]})
        messages.append({"role": "user", "content": user_reinforced_content})

        # 5. Stream completion using the dedicated OllamaService
        generation_start = time.time()
        try:
            async for token in ollama_service.generate_stream(
                model=ai_config.active_model_name,
                messages=messages,
                options={"temperature": 0.1} # Lower temp for strict factual matching
            ):
                yield token
            
            generation_time_ms = int((time.time() - generation_start) * 1000)
            print(f"[AI LOG] Generation Time: {generation_time_ms}ms")
        except Exception as e:
            # Raise a clean RuntimeError
            raise RuntimeError("Ollama server is not running.") from e

ai_model_service = AIModelService()
