# MediAssist AI Dataset Generation Module

This module contains the script to automatically and deterministically compile the fine-tuning instruction-response dataset from the structured medical sheets.

## Structure
- `generate_dataset.py`: Scans all Markdown (`.md`) files in `backend/data/documents/`, extracts details for the 18 main question types, parses the document FAQs (8–10 per sheet), deduplicates, validates, and outputs the resulting QLoRA instruction pairs.

## How to Run

1. Open your terminal and navigate to the `backend/` directory:
   ```bash
   cd backend
   ```

2. Run the dataset generator script:
   ```bash
   python scripts/generate_dataset.py
   ```

3. The script will automatically parse all medicine reference files and output the dataset to:
   `backend/data/training/medicine_dataset.jsonl`

## Adding New Medicines
If you add new Markdown reference documents to `backend/data/documents/` in the future, simply re-run the generator script to automatically include them in the training dataset.
