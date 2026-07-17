import os
from pathlib import Path

# Base Directories
TRAINING_DIR = Path(__file__).parent.resolve()
BACKEND_DIR = TRAINING_DIR.parent
PROJECT_ROOT = BACKEND_DIR.parent

# Dataset Config
DATASET_PATH = BACKEND_DIR / "data" / "training" / "medicine_dataset.jsonl"
PREPARED_DATA_DIR = TRAINING_DIR / "prepared_dataset"

# Base Model Config
# Defaulting to Qwen2.5-7B-Instruct since it corresponds to "Qwen3 8B" in Ollama / template environment
BASE_MODEL_NAME = os.getenv("BASE_MODEL_NAME", "Qwen/Qwen2.5-7B-Instruct")

# Output Paths
LORA_ADAPTER_DIR = TRAINING_DIR / "lora_adapter"
MERGED_MODEL_DIR = TRAINING_DIR / "merged_model"
OLLAMA_MODEL_FILE = TRAINING_DIR / "Modelfile"

# BitsAndBytes 4-bit Quantization Config
USE_4BIT = True
BNB_4BIT_COMPUTE_DTYPE = "float16" # fallback to float16 since some devices lack bfloat16
BNB_4BIT_QUANT_TYPE = "nf4"
USE_DOUBLE_QUANT = True

# LoRA Config
LORA_RANK = 16
LORA_ALPHA = 16
LORA_DROPOUT = 0.05
LORA_TARGET_MODULES = [
    "q_proj",
    "k_proj",
    "v_proj",
    "o_proj",
    "gate_proj",
    "up_proj",
    "down_proj"
]

# Training Config
NUM_EPOCHS = 3
LEARNING_RATE = 2e-4
BATCH_SIZE = 1 # Small batch size for resource constraint (e.g. 6GB VRAM)
GRADIENT_ACCUMULATION_STEPS = 8 # Accumulate to get an effective batch size of 8
OPTIMIZER = "paged_adamw_32bit"
WEIGHT_DECAY = 0.01
WARMUP_RATIO = 0.03
LR_SCHEDULER_TYPE = "cosine"
LOGGING_STEPS = 10
SAVE_STEPS = 50
EVAL_STEPS = 50
EVAL_SIZE = 0.1 # 10% validation split
MAX_SEQ_LENGTH = 1024
