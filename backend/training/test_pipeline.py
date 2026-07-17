import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent.resolve()))

import unittest
import os
import config
from prepare_dataset import format_sample, load_and_prepare_dataset
from inference import format_prompt

class TestQLoRAPipeline(unittest.TestCase):
    
    def test_training_config(self):
        """
        Verify that training configurations are set according to user specifications.
        """
        self.assertEqual(config.LORA_RANK, 16)
        self.assertEqual(config.LORA_ALPHA, 16)
        self.assertEqual(config.LORA_DROPOUT, 0.05)
        
        # Check target modules
        expected_modules = ["q_proj", "k_proj", "v_proj", "o_proj", "gate_proj", "up_proj", "down_proj"]
        for module in expected_modules:
            self.assertIn(module, config.LORA_TARGET_MODULES)
            
        # Check training hyperparams
        self.assertEqual(config.NUM_EPOCHS, 3)
        self.assertEqual(config.LEARNING_RATE, 2e-4)
        
    def test_prompt_formatting(self):
        """
        Verify that formatting functions conform to ChatML structure.
        """
        sample = format_sample("Test Instruction", "Test Input", "Test Output")
        self.assertIn("<|im_start|>system", sample["text"])
        self.assertIn("<|im_start|>user", sample["text"])
        self.assertIn("<|im_start|>assistant", sample["text"])
        self.assertIn("Test Instruction", sample["text"])
        self.assertIn("Test Input", sample["text"])
        self.assertIn("Test Output", sample["text"])
        
        inf_prompt = format_prompt("Verify instruction")
        self.assertIn("<|im_start|>user\nVerify instruction<|im_end|>", inf_prompt)
        self.assertTrue(inf_prompt.endswith("<|im_start|>assistant\n"))

    def test_dataset_loading(self):
        """
        Verify raw JSONL dataset loading and train/eval splits.
        """
        self.assertTrue(os.path.exists(config.DATASET_PATH), f"Dataset not found at {config.DATASET_PATH}")
        dataset_dict = load_and_prepare_dataset(config.DATASET_PATH, eval_size=0.1)
        
        self.assertIn("train", dataset_dict)
        self.assertIn("eval", dataset_dict)
        
        # Ensure splits are correct ratio
        total_samples = len(dataset_dict["train"]) + len(dataset_dict["eval"])
        self.assertGreater(total_samples, 0)
        self.assertAlmostEqual(len(dataset_dict["eval"]) / total_samples, 0.1, delta=0.05)

    def test_target_paths_config(self):
        """
        Verify that output paths for LoRA adapters, merged models, and Modelfile are defined.
        """
        self.assertIsNotNone(config.LORA_ADAPTER_DIR)
        self.assertIsNotNone(config.MERGED_MODEL_DIR)
        self.assertIsNotNone(config.OLLAMA_MODEL_FILE)

if __name__ == "__main__":
    unittest.main()
