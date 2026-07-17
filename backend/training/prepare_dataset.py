import json
import os
from sklearn.model_selection import train_test_split
from datasets import Dataset, DatasetDict
from transformers import AutoTokenizer
import config

def format_sample(instruction, input_text, output_text):
    """
    Formats instruction, input, and output into standard Qwen ChatML format.
    """
    system_prompt = (
        "You are a dedicated MediAssist AI Clinical Assistant. Your knowledge is strictly limited to "
        "medications, pharmacology, dosage guidelines, drug interactions, food/lifestyle interactions, "
        "healthcare routine advice, and general physical wellness. Answer the user's question accurately."
    )
    
    user_content = f"{instruction}\n{input_text}".strip()
    
    text = (
        f"<|im_start|>system\n{system_prompt}<|im_end|>\n"
        f"<|im_start|>user\n{user_content}<|im_end|>\n"
        f"<|im_start|>assistant\n{output_text}<|im_end|>"
    )
    return {"text": text}

def load_and_prepare_dataset(dataset_path, eval_size=0.1):
    """
    Loads JSONL dataset, formats it, and splits it into train/eval sets.
    """
    if not os.path.exists(dataset_path):
        raise FileNotFoundError(f"Dataset not found at: {dataset_path}")
        
    formatted_data = []
    with open(dataset_path, "r", encoding="utf-8") as f:
        for line in f:
            if not line.strip():
                continue
            data = json.loads(line)
            inst = data.get("instruction", "")
            inp = data.get("input", "")
            out = data.get("output", "")
            
            # Skip empty entries
            if not inst or not out:
                continue
                
            formatted = format_sample(inst, inp, out)
            formatted_data.append(formatted)
            
    print(f"Loaded and formatted {len(formatted_data)} samples.")
    
    # Train / Val Split
    train_data, eval_data = train_test_split(formatted_data, test_size=eval_size, random_state=42)
    
    # Convert to Hugging Face Dataset
    train_dataset = Dataset.from_list(train_data)
    eval_dataset = Dataset.from_list(eval_data)
    
    dataset_dict = DatasetDict({
        "train": train_dataset,
        "eval": eval_dataset
    })
    
    return dataset_dict

def tokenize_function(examples, tokenizer, max_length):
    """
    Tokenizes the text content for Supervised Fine-Tuning.
    """
    return tokenizer(
        examples["text"],
        truncation=True,
        max_length=max_length,
        padding="max_length"
    )

def prepare_dataset_for_training(tokenizer=None):
    """
    Saves prepared train and eval datasets.
    """
    print(f"Preparing dataset from: {config.DATASET_PATH}")
    dataset_dict = load_and_prepare_dataset(config.DATASET_PATH, config.EVAL_SIZE)
    
    if tokenizer is not None:
        print("Tokenizing dataset...")
        tokenized_datasets = dataset_dict.map(
            lambda x: tokenize_function(x, tokenizer, config.MAX_SEQ_LENGTH),
            batched=True,
            remove_columns=["text"]
        )
        os.makedirs(config.PREPARED_DATA_DIR, exist_ok=True)
        tokenized_datasets.save_to_disk(str(config.PREPARED_DATA_DIR))
        print(f"Tokenized dataset saved to {config.PREPARED_DATA_DIR}")
        return tokenized_datasets
    else:
        # Save raw text dataset
        os.makedirs(config.PREPARED_DATA_DIR, exist_ok=True)
        dataset_dict.save_to_disk(str(config.PREPARED_DATA_DIR))
        print(f"Prepared raw dataset saved to {config.PREPARED_DATA_DIR}")
        return dataset_dict

if __name__ == "__main__":
    # If run directly, prepare raw datasets
    prepare_dataset_for_training()
