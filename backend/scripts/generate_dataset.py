import os
import json
import re
from pathlib import Path
from typing import Dict, List, Tuple, Any

def clean_text(text: str) -> str:
    """Cleans excess spaces and newlines from parsed sections."""
    if not text:
        return ""
    # Strip horizontal rule dividers
    text = re.sub(r'---\s*\n', '', text)
    return text.strip()

def parse_markdown_document(filepath: Path) -> Tuple[str, str, Dict[str, str], List[Tuple[str, str]]]:
    """
    Parses a medicine Markdown document.
    Returns:
      - medicine_name (cleaned name, e.g. 'Paracetamol')
      - medicine_full_name (full bolded name, e.g. 'Paracetamol (Acetaminophen)')
      - sections (dict of heading -> content)
      - faqs (list of tuples of (question, answer))
    """
    content = filepath.read_text(encoding="utf-8")
    
    # Extract bolded medicine name from top
    medicine_full_name = "Unknown"
    match = re.search(r'\*\*([^*]+)\*\*', content)
    if match:
        medicine_full_name = match.group(1).strip()
    
    # Clean name (remove parenthesis aliases)
    medicine_name = re.sub(r'\s*\(.*?\)', '', medicine_full_name).strip()
    if not medicine_name or medicine_name == "Unknown":
        # Fallback to filename cleaning
        name_part = filepath.stem
        name_part = re.sub(r'^\d+_', '', name_part)
        medicine_name = name_part.strip()
        medicine_full_name = medicine_name

    # Split into sections based on ## headers
    sections = {}
    current_heading = "General"
    current_content = []
    
    lines = content.split("\n")
    for line in lines:
        if line.startswith("## "):
            if current_content:
                sections[current_heading] = clean_text("\n".join(current_content))
            current_heading = line[3:].strip().lower()
            current_content = []
        elif line.startswith("# "):
            pass  # Skip main title
        else:
            current_content.append(line)
            
    if current_content:
        sections[current_heading] = clean_text("\n".join(current_content))

    # Parse Warnings subheadings (Pregnancy, Breastfeeding, etc.)
    warnings_content = sections.get("warnings", "")
    warning_subsections = {}
    if warnings_content:
        curr_sub = "general"
        curr_lines = []
        for line in warnings_content.split("\n"):
            if line.startswith("### "):
                if curr_lines:
                    warning_subsections[curr_sub] = clean_text("\n".join(curr_lines))
                curr_sub = line[4:].strip().lower()
                curr_lines = []
            else:
                curr_lines.append(line)
        if curr_lines:
            warning_subsections[curr_sub] = clean_text("\n".join(curr_lines))
            
    # Parse FAQs
    faqs = []
    faq_content = sections.get("frequently asked questions", "")
    if faq_content:
        curr_q = None
        curr_a = []
        for line in faq_content.split("\n"):
            if line.startswith("### Q:"):
                if curr_q and curr_a:
                    faqs.append((curr_q, clean_text("\n".join(curr_a))))
                curr_q = line[6:].strip()
                curr_a = []
            elif line.strip().startswith("**A:**"):
                ans_line = re.sub(r'^\*\*A:\*\*\s*', '', line.strip())
                curr_a.append(ans_line)
            else:
                if curr_q:
                    curr_a.append(line)
        if curr_q and curr_a:
            faqs.append((curr_q, clean_text("\n".join(curr_a))))

    # Merge warning subsections into the main sections dictionary
    for k, v in warning_subsections.items():
        sections[k] = v

    return medicine_name, medicine_full_name, sections, faqs

def generate_instruction_pairs(
    med_name: str, 
    med_full_name: str, 
    sections: Dict[str, str], 
    faqs: List[Tuple[str, str]]
) -> List[Dict[str, str]]:
    """Generates the QLoRA dataset pairs for a parsed medicine sheet."""
    pairs = []
    
    # Helper to add a pair with input=""
    def add_pair(q: str, a: str):
        if q and a:
            pairs.append({
                "instruction": q.strip(),
                "input": "",
                "output": a.strip()
            })

    # Heading mappings
    # Format: (Question Template, Section Key, Fallback Section Key)
    mappings = [
        # 1. Explain <medicine> / What is <medicine>?
        ("Explain {med_full_name}.", "ai summary", "description"),
        ("Explain {med_name}.", "ai summary", "description"),
        ("What is {med_full_name}?", "description", "ai summary"),
        ("What is {med_name}?", "description", "ai summary"),
        
        # 2. Primary Uses
        ("What are the primary uses?", "primary uses", None),
        ("What are the primary uses of {med_name}?", "primary uses", None),
        
        # 3. How does it work?
        ("How does it work?", "how it works", None),
        ("How does {med_name} work?", "how it works", None),
        
        # 4. Available Strengths
        ("What are the available strengths?", "available strengths", None),
        ("What are the available strengths of {med_name}?", "available strengths", None),
        
        # 5. Recommended Dosage
        ("What is the recommended dosage?", "dosage information", None),
        ("What is the recommended dosage of {med_name}?", "dosage information", None),
        
        # 6. How should it be taken?
        ("How should it be taken?", "how to take", None),
        ("How should {med_name} be taken?", "how to take", None),
        
        # 7. Common Side Effects
        ("What are the common side effects?", "common side effects", None),
        ("What are the common side effects of {med_name}?", "common side effects", None),
        
        # 8. Serious Side Effects
        ("What are the serious side effects?", "serious side effects", None),
        ("What are the serious side effects of {med_name}?", "serious side effects", None),
        
        # 9. Warnings
        ("What warnings should patients know?", "warnings", None),
        ("What warnings should patients know about {med_name}?", "warnings", None),
        
        # 10. Pregnancy & Breastfeeding (under Warning subheadings)
        ("Can it be taken during pregnancy?", "pregnancy", None),
        ("Can {med_name} be taken during pregnancy?", "pregnancy", None),
        ("Is it safe while breastfeeding?", "breastfeeding", None),
        ("Is {med_name} safe while breastfeeding?", "breastfeeding", None),
        
        # 11. Drug Interactions
        ("What drug interactions exist?", "drug interactions", None),
        ("What drug interactions exist for {med_name}?", "drug interactions", None),
        
        # 12. Food Interactions
        ("What food interactions exist?", "food interactions", None),
        ("What food interactions exist for {med_name}?", "food interactions", None),
        
        # 13. Contraindications
        ("Who should avoid this medicine?", "contraindications", None),
        ("Who should avoid {med_name}?", "contraindications", None),
        
        # 14. Overdose
        ("What happens in case of overdose?", "overdose information", None),
        ("What happens in case of {med_name} overdose?", "overdose information", None),
        
        # 15. Storage
        ("How should it be stored?", "storage instructions", None),
        ("How should {med_name} be stored?", "storage instructions", None),
        
        # 16. Lifestyle
        ("What lifestyle recommendations should be followed?", "lifestyle recommendations", None),
        ("What lifestyle recommendations should be followed while taking {med_name}?", "lifestyle recommendations", None),
    ]

    for q_temp, key, fallback_key in mappings:
        ans = sections.get(key, "")
        if not ans and fallback_key:
            ans = sections.get(fallback_key, "")
            
        if ans:
            q_formatted = q_temp.format(med_name=med_name, med_full_name=med_full_name)
            add_pair(q_formatted, ans)

    # 17. FAQs (typically 8-10 pairs)
    for q, a in faqs:
        add_pair(q, a)
        
    return pairs

def main():
    # Setup paths relative to script
    script_dir = Path(__file__).parent
    backend_dir = script_dir.parent
    docs_dir = backend_dir / "data" / "documents"
    output_dir = backend_dir / "data" / "training"
    output_file = output_dir / "medicine_dataset.jsonl"
    
    # Ensure directories exist
    output_dir.mkdir(parents=True, exist_ok=True)

    md_files = sorted(list(docs_dir.glob("*.md")))
    if not md_files:
        print(f"[ERROR] No Markdown files found in: {docs_dir}")
        return

    all_pairs = []
    medicines_processed = []

    print(f"Scanning {len(md_files)} reference sheets...")
    for md_path in md_files:
        med_name, med_full_name, sections, faqs = parse_markdown_document(md_path)
        pairs = generate_instruction_pairs(med_name, med_full_name, sections, faqs)
        all_pairs.extend(pairs)
        medicines_processed.append(med_name)

    # Deduplicate instruction/output pairs
    seen = set()
    deduped_pairs = []
    for pair in all_pairs:
        # Create a unique key for deduplication
        key = (pair["instruction"], pair["output"])
        if key not in seen:
            seen.add(key)
            deduped_pairs.append(pair)

    # Validate JSON records before writing
    valid_records = []
    for record in deduped_pairs:
        try:
            # Check properties exist
            assert "instruction" in record
            assert "input" in record
            assert "output" in record
            # Validate serializability
            json_str = json.dumps(record, ensure_ascii=False)
            # Add to valid records
            valid_records.append(record)
        except Exception as e:
            print(f"[WARNING] Invalid JSON record found and skipped: {record}. Error: {e}")

    # Write JSONL output file
    with open(output_file, "w", encoding="utf-8") as f:
        for record in valid_records:
            f.write(json.dumps(record, ensure_ascii=False) + "\n")

    # Output Summary
    print("\n" + "="*40)
    print("QLoRA DATASET GENERATION SUMMARY")
    print("="*40)
    print(f"Medicines Processed ({len(medicines_processed)}):")
    for med in sorted(medicines_processed):
        print(f" - {med}")
    print(f"\nTotal Instruction Pairs Generated: {len(valid_records)}")
    print(f"Output File Path: {output_file.resolve()}")
    print("="*40 + "\n")

if __name__ == "__main__":
    main()
