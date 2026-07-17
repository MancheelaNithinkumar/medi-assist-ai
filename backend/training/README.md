# MediAssist AI - QLoRA Fine-Tuning Pipeline

This folder contains the complete local pipeline to fine-tune `Qwen3 8B` (configured via Hugging Face/Ollama) on the medication dataset using QLoRA, merge the adapter, and export the resulting model to Ollama.

## Folder Structure

```text
backend/training/
├── config.py           # Training, Quantization, and Hyperparameter configurations
├── prepare_dataset.py  # Loads, formats, and splits medicine_dataset.jsonl
├── train.py            # Main QLoRA training script using PEFT
├── merge_adapter.py    # Merges LoRA adapter into the base model
├── inference.py        # Independent inference verification script
├── test_pipeline.py    # Unit tests for dataset, configuration, and inference
├── Modelfile           # Ollama configuration for creating the model
├── requirements.txt    # Fine-tuning dependencies
└── README.md           # This documentation
```

## Setup Instructions

1. **Activate Environment**:
   It is recommended to run training inside a virtual environment with GPU support. You can use the workspace environment:
   ```bash
   # From project root
   .\mediassist-training\.venv\Scripts\activate
   ```

2. **Install Dependencies**:
   Install training-specific libraries:
   ```bash
   pip install -r backend/training/requirements.txt
   ```
   > Note: If you want to use the GPU, ensure you install a CUDA-compatible version of PyTorch first:
   ```bash
   pip install torch --index-url https://download.pytorch.org/whl/cu121
   ```

## Workflow Execution

### Step 1: Dataset Preparation
Format and prepare the training dataset from the raw JSONL file:
```bash
python backend/training/prepare_dataset.py
```
This formats dataset samples into ChatML template format and splits them into train/eval sets inside the `prepared_dataset/` folder.

### Step 2: Running Fine-Tuning
Execute the QLoRA training pipeline:
```bash
python backend/training/train.py
```
This loads the base model in 4-bit, attaches the LoRA adapter (rank=16, alpha=16), and runs training for 3 epochs. The final adapter is saved to `backend/training/lora_adapter/`.

### Step 3: Verifying Adapter Inference
Run inference to verify the fine-tuned adapter:
```bash
python backend/training/inference.py --model_type adapter --prompt "What is the recommended dosage for Amoxicillin?"
```

### Step 4: Merging Model Weights
Merge the trained LoRA adapter back into the FP16 base model weights:
```bash
python backend/training/merge_adapter.py
```
The full merged weights will be written to `backend/training/merged_model/`.

### Step 5: Ollama Deployment
Create and register the merged model inside Ollama:
```bash
ollama create qwen3:8b-merged -f backend/training/Modelfile
```

---

## Backend Project Integration

You can switch the model that the MediAssist AI application runs by updating the backend's environment variables in `backend/.env`:

1. **Base Model (Default)**:
   ```env
   AI_MODEL_TYPE=base
   OLLAMA_MODEL=qwen3:8b
   ```

2. **Merged Model**:
   ```env
   AI_MODEL_TYPE=merged
   OLLAMA_MERGED_MODEL=qwen3:8b-merged
   ```
   *(Ensure you have run `ollama create qwen3:8b-merged -f backend/training/Modelfile` first)*
