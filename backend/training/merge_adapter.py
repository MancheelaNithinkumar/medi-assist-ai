import os
import torch
from transformers import AutoModelForCausalLM, AutoTokenizer
from peft import PeftModel
import config

def merge():
    print(f"Loading base model: {config.BASE_MODEL_NAME}")
    device_map = "auto" if torch.cuda.is_available() else "cpu"
    
    # Load base model in 16-bit (FP16/BF16) or 32-bit if CPU
    torch_dtype = torch.float16 if torch.cuda.is_available() else torch.float32
    
    base_model = AutoModelForCausalLM.from_pretrained(
        config.BASE_MODEL_NAME,
        torch_dtype=torch_dtype,
        device_map=device_map,
        trust_remote_code=True
    )
    
    print(f"Loading tokenizer from base model: {config.BASE_MODEL_NAME}")
    tokenizer = AutoTokenizer.from_pretrained(config.BASE_MODEL_NAME, trust_remote_code=True)
    
    # Load Peft Model
    print(f"Loading LoRA adapter from: {config.LORA_ADAPTER_DIR}")
    if not os.path.exists(config.LORA_ADAPTER_DIR):
        raise FileNotFoundError(f"LoRA adapter directory not found: {config.LORA_ADAPTER_DIR}. Run training first.")
        
    model = PeftModel.from_pretrained(
        base_model,
        str(config.LORA_ADAPTER_DIR),
        device_map=device_map
    )
    
    # Merge weights
    print("Merging LoRA weights with base model...")
    merged_model = model.merge_and_unload()
    
    # Save Merged Model
    print(f"Saving merged model to: {config.MERGED_MODEL_DIR}")
    os.makedirs(config.MERGED_MODEL_DIR, exist_ok=True)
    merged_model.save_pretrained(str(config.MERGED_MODEL_DIR))
    tokenizer.save_pretrained(str(config.MERGED_MODEL_DIR))
    
    print("Model successfully merged and saved!")

if __name__ == "__main__":
    merge()
