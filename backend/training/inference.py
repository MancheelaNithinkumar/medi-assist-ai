import os
import argparse
import torch
from transformers import AutoModelForCausalLM, AutoTokenizer
from peft import PeftModel
import config

def format_prompt(prompt_text):
    system_prompt = (
        "You are a dedicated MediAssist AI Clinical Assistant. Your knowledge is strictly limited to "
        "medications, pharmacology, dosage guidelines, drug interactions, food/lifestyle interactions, "
        "healthcare routine advice, and general physical wellness. Answer the user's question accurately."
    )
    return (
        f"<|im_start|>system\n{system_prompt}<|im_end|>\n"
        f"<|im_start|>user\n{prompt_text}<|im_end|>\n"
        f"<|im_start|>assistant\n"
    )

def run_inference(model_type, prompt_text, max_new_tokens=256):
    device = "cuda" if torch.cuda.is_available() else "cpu"
    torch_dtype = torch.float16 if torch.cuda.is_available() else torch.float32
    
    print(f"Running inference using model type: {model_type} on {device}")
    
    # 1. Load Tokenizer & Model based on model_type
    if model_type == "base":
        print(f"Loading base model: {config.BASE_MODEL_NAME}")
        tokenizer = AutoTokenizer.from_pretrained(config.BASE_MODEL_NAME, trust_remote_code=True)
        model = AutoModelForCausalLM.from_pretrained(
            config.BASE_MODEL_NAME,
            torch_dtype=torch_dtype,
            device_map="auto" if torch.cuda.is_available() else None,
            trust_remote_code=True
        )
    elif model_type == "adapter":
        print(f"Loading adapter model from: {config.LORA_ADAPTER_DIR} on top of base model")
        tokenizer = AutoTokenizer.from_pretrained(str(config.LORA_ADAPTER_DIR))
        base_model = AutoModelForCausalLM.from_pretrained(
            config.BASE_MODEL_NAME,
            torch_dtype=torch_dtype,
            device_map="auto" if torch.cuda.is_available() else None,
            trust_remote_code=True
        )
        model = PeftModel.from_pretrained(base_model, str(config.LORA_ADAPTER_DIR))
    elif model_type == "merged":
        print(f"Loading merged model from: {config.MERGED_MODEL_DIR}")
        tokenizer = AutoTokenizer.from_pretrained(str(config.MERGED_MODEL_DIR))
        model = AutoModelForCausalLM.from_pretrained(
            str(config.MERGED_MODEL_DIR),
            torch_dtype=torch_dtype,
            device_map="auto" if torch.cuda.is_available() else None,
            trust_remote_code=True
        )
    else:
        raise ValueError(f"Unknown model type: {model_type}. Choose 'base', 'adapter', or 'merged'.")
        
    if tokenizer.pad_token is None:
        tokenizer.pad_token = tokenizer.eos_token
        
    # Move model to device if not loaded via device_map auto
    if device == "cuda" and not hasattr(model, "hf_device_map"):
        model = model.to(device)
        
    # 2. Format and Tokenize Input
    formatted_prompt = format_prompt(prompt_text)
    inputs = tokenizer(formatted_prompt, return_tensors="pt")
    inputs = {k: v.to(device) for k, v in inputs.items()}
    
    # 3. Generate response
    print("\nGenerating response...")
    with torch.no_grad():
        outputs = model.generate(
            **inputs,
            max_new_tokens=max_new_tokens,
            do_sample=True,
            temperature=0.3,
            top_p=0.9,
            pad_token_id=tokenizer.pad_token_id,
            eos_token_id=tokenizer.eos_token_id
        )
        
    # Decode only the newly generated tokens
    input_len = inputs["input_ids"].shape[1]
    generated_tokens = outputs[0][input_len:]
    response = tokenizer.decode(generated_tokens, skip_special_tokens=True)
    
    print("\n=== AI Response ===")
    print(response)
    print("===================\n")
    return response

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Run inference using the fine-tuned model variants.")
    parser.add_argument(
        "--model_type",
        type=str,
        default="base",
        choices=["base", "adapter", "merged"],
        help="Model variant to run inference on: 'base', 'adapter', or 'merged'"
    )
    parser.add_argument(
        "--prompt",
        type=str,
        default="What is the recommended dosage for Amoxicillin?",
        help="Prompt to run inference on"
    )
    parser.add_argument(
        "--max_tokens",
        type=int,
        default=256,
        help="Maximum new tokens to generate"
    )
    
    args = parser.parse_args()
    run_inference(args.model_type, args.prompt, args.max_tokens)
