import os
import sys
import torch
from transformers import (
    AutoModelForCausalLM,
    AutoTokenizer,
    BitsAndBytesConfig,
    TrainingArguments,
    Trainer,
    DataCollatorForLanguageModeling
)
from peft import LoraConfig, get_peft_model, prepare_model_for_kbit_training
import config
from prepare_dataset import load_and_prepare_dataset

def train():
    print(f"CUDA Available: {torch.cuda.is_available()}")
    if torch.cuda.is_available():
        print(f"Device Name: {torch.cuda.get_device_name(0)}")
        device_map = "auto"
    else:
        print("WARNING: CUDA is not available. Training on CPU will be extremely slow.")
        device_map = {"": "cpu"}

    # 1. Load Tokenizer
    print(f"Loading tokenizer: {config.BASE_MODEL_NAME}")
    tokenizer = AutoTokenizer.from_pretrained(
        config.BASE_MODEL_NAME,
        trust_remote_code=True,
        padding_side="right"
    )
    if tokenizer.pad_token is None:
        tokenizer.pad_token = tokenizer.eos_token

    # 2. Configure 4-bit Quantization (BitsAndBytes)
    bnb_config = None
    if torch.cuda.is_available() and config.USE_4BIT:
        print("Configuring 4-bit quantization...")
        compute_dtype = torch.float16
        if config.BNB_4BIT_COMPUTE_DTYPE == "bfloat16":
            compute_dtype = torch.bfloat16
            
        bnb_config = BitsAndBytesConfig(
            load_in_4bit=True,
            bnb_4bit_quant_type=config.BNB_4BIT_QUANT_TYPE,
            bnb_4bit_compute_dtype=compute_dtype,
            bnb_4bit_use_double_quant=config.USE_DOUBLE_QUANT,
        )
    else:
        print("Quantization is disabled (or running on CPU without CUDA). Loading model in full/half precision.")

    # 3. Load Base Model
    print(f"Loading base model: {config.BASE_MODEL_NAME}")
    model_kwargs = {
        "device_map": device_map,
        "trust_remote_code": True,
    }
    if bnb_config is not None:
        model_kwargs["quantization_config"] = bnb_config
    else:
        model_kwargs["torch_dtype"] = torch.float16 if torch.cuda.is_available() else torch.float32

    model = AutoModelForCausalLM.from_pretrained(
        config.BASE_MODEL_NAME,
        **model_kwargs
    )

    # 4. Prepare model for QLoRA
    if bnb_config is not None:
        model = prepare_model_for_kbit_training(model)

    # Configure LoRA adapter settings
    lora_config = LoraConfig(
        r=config.LORA_RANK,
        lora_alpha=config.LORA_ALPHA,
        target_modules=config.LORA_TARGET_MODULES,
        lora_dropout=config.LORA_DROPOUT,
        bias="none",
        task_type="CAUSAL_LM"
    )
    
    print("Setting up PEFT LoRA adapter...")
    model = get_peft_model(model, lora_config)
    model.print_trainable_parameters()

    # 5. Load and Prepare Datasets
    dataset_dict = load_and_prepare_dataset(config.DATASET_PATH, config.EVAL_SIZE)
    
    def tokenize_func(examples):
        return tokenizer(
            examples["text"],
            truncation=True,
            max_length=config.MAX_SEQ_LENGTH,
            padding=False # Let data collator pad dynamically
        )
        
    print("Tokenizing datasets...")
    tokenized_datasets = dataset_dict.map(
        tokenize_func,
        batched=True,
        remove_columns=["text"]
    )
    
    # 6. Define Training Arguments
    training_args = TrainingArguments(
        output_dir=str(config.LORA_ADAPTER_DIR),
        num_train_epochs=config.NUM_EPOCHS,
        per_device_train_batch_size=config.BATCH_SIZE,
        per_device_eval_batch_size=config.BATCH_SIZE,
        gradient_accumulation_steps=config.GRADIENT_ACCUMULATION_STEPS,
        optim=config.OPTIMIZER,
        learning_rate=config.LEARNING_RATE,
        weight_decay=config.WEIGHT_DECAY,
        warmup_ratio=config.WARMUP_RATIO,
        lr_scheduler_type=config.LR_SCHEDULER_TYPE,
        logging_steps=config.LOGGING_STEPS,
        save_strategy="steps",
        save_steps=config.SAVE_STEPS,
        evaluation_strategy="steps",
        eval_steps=config.EVAL_STEPS,
        fp16=torch.cuda.is_available() and not torch.cuda.is_bf16_supported(),
        bf16=torch.cuda.is_available() and torch.cuda.is_bf16_supported(),
        logging_dir=str(config.TRAINING_DIR / "logs"),
        report_to="none",
        load_best_model_at_end=True,
        metric_for_best_model="loss"
    )

    # 7. Initialize Trainer
    trainer = Trainer(
        model=model,
        args=training_args,
        train_dataset=tokenized_datasets["train"],
        eval_dataset=tokenized_datasets["eval"],
        data_collator=DataCollatorForLanguageModeling(tokenizer=tokenizer, mlm=False)
    )

    # 8. Start Fine-Tuning
    print("Starting fine-tuning...")
    trainer.train()

    # 9. Save Trained LoRA Adapter
    print(f"Saving fine-tuned adapter to {config.LORA_ADAPTER_DIR}")
    model.save_pretrained(str(config.LORA_ADAPTER_DIR))
    tokenizer.save_pretrained(str(config.LORA_ADAPTER_DIR))
    print("Training complete!")

if __name__ == "__main__":
    train()
