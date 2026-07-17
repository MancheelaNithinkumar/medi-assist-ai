import os
from pathlib import Path

# Paths
BASE_DIR = Path(__file__).parent.parent.parent
DATA_DIR = BASE_DIR / "data"
VECTOR_DB_DIR = DATA_DIR / "chroma"
DOCUMENTS_DIR = DATA_DIR / "documents"

# Ensure directories exist
VECTOR_DB_DIR.mkdir(parents=True, exist_ok=True)
DOCUMENTS_DIR.mkdir(parents=True, exist_ok=True)

class AIConfig:
    BASE_DIR = Path(__file__).parent.parent.parent
    DATA_DIR = BASE_DIR / "data"
    VECTOR_DB_DIR = DATA_DIR / "chroma"
    DOCUMENTS_DIR = DATA_DIR / "documents"

    OLLAMA_BASE_URL: str = os.getenv("OLLAMA_BASE_URL", os.getenv("OLLAMA_URL", "http://localhost:11434"))
    OLLAMA_MODEL: str = os.getenv("OLLAMA_MODEL", "qwen3:8b")
    EMBEDDING_MODEL_NAME: str = os.getenv("EMBEDDING_MODEL_NAME", "all-MiniLM-L6-v2")
    
    # Model type choices: "base", "adapter", "merged"
    AI_MODEL_TYPE: str = os.getenv("AI_MODEL_TYPE", "base")
    
    # Base Ollama model name details
    OLLAMA_ADAPTER_MODEL: str = os.getenv("OLLAMA_ADAPTER_MODEL", f"{OLLAMA_MODEL}-adapter")
    OLLAMA_MERGED_MODEL: str = os.getenv("OLLAMA_MERGED_MODEL", f"{OLLAMA_MODEL}-merged")
    
    @property
    def active_model_name(self) -> str:
        """
        Dynamically returns the appropriate model identifier based on model type configuration,
        decoupling business logic from backend model changes.
        """
        if self.AI_MODEL_TYPE == "adapter":
            return self.OLLAMA_ADAPTER_MODEL
        elif self.AI_MODEL_TYPE == "merged":
            return self.OLLAMA_MERGED_MODEL
        return self.OLLAMA_MODEL

    @property
    def OLLAMA_URL(self) -> str:
        # Keep backwards compatibility for references to OLLAMA_URL
        return self.OLLAMA_BASE_URL

ai_config = AIConfig()
