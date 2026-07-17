from typing import List, Any

class AIService:
    def generate_health_tip(self, medicines: List[Any]) -> str:
        """
        Generates rules-based clinical health tips for active medication schedules.
        """
        if not medicines:
            return "Welcome to MediAssist AI! Add your current medications to see customized, AI-driven health tips, scheduling alerts, and timing instructions."
        
        tips = []
        
        # 1. Drug-specific clinical guidelines (High priority)
        for med in medicines:
            name_lower = med.name.lower()
            generic_lower = (med.generic_name or "").lower()
            
            # Cholesterol / Statins
            if "statin" in name_lower or "statin" in generic_lower or "lipitor" in name_lower or "zocor" in name_lower:
                tips.append(f"Statin Care: {med.name} works best when taken in the evening since cholesterol synthesis in the liver peaks overnight. Also, limit grapefruit juice consumption.")
                break
            
            # Blood Pressure / ACE Inhibitors / Beta Blockers
            elif any(x in name_lower or x in generic_lower for x in ["pril", "lol", "lisinopril", "metoprolol", "amlodipine"]):
                tips.append(f"Hydration Tip: While taking blood pressure medication like {med.name}, stand up slowly from sitting or lying down to prevent lightheadedness (orthostatic hypotension).")
                break
                
            # Antibiotics
            elif any(x in name_lower or x in generic_lower for x in ["amoxicillin", "cillin", "mycin", "floxin", "penicillin"]):
                tips.append(f"Important: Ensure you complete the full course of your antibiotic ({med.name}) even if you feel completely better. Stopping early can lead to bacterial resistance.")
                break
                
            # Diabetes meds
            elif any(x in name_lower or x in generic_lower for x in ["metformin", "glipizide", "insulin"]):
                tips.append(f"Blood Sugar Info: For {med.name}, watch for signs of low blood sugar (dizziness, sweating, shakiness). Always carry a fast-acting sugar source like juice or candy.")
                break
 
            # Painkillers / NSAIDs
            elif any(x in name_lower or x in generic_lower for x in ["ibuprofen", "advil", "naproxen", "aspirin"]):
                tips.append(f"Gastric Safety: Long-term use of NSAIDs like {med.name} can irritate the stomach. Keep doses to the minimum effective amount and take with food.")
                break

            # Paracetamol / Acetaminophen
            elif any(x in name_lower or x in generic_lower for x in ["paracetamol", "acetaminophen", "tylenol", "panadol"]):
                tips.append(f"Liver Safety: For {med.name}, do not exceed 4,000mg in 24 hours. Be cautious as many over-the-counter cold/flu remedies also contain acetaminophen.")
                break

        # 2. Analyze food timing (Medium priority)
        before_food_meds = [m for m in medicines if m.before_food]
        after_food_meds = [m for m in medicines if m.after_food]
        
        if before_food_meds:
            med_names = ", ".join([m.name for m in before_food_meds[:2]])
            tips.append(f"Absorption Alert: {med_names} should be taken before food. Make sure to take them on an empty stomach, typically 30-60 minutes before your meal.")
            
        if after_food_meds:
            med_names = ", ".join([m.name for m in after_food_meds[:2]])
            tips.append(f"Stomach Care: Since you are taking {med_names} after food, ensure you have a light meal or snack first. This helps minimize stomach irritation and improves tolerability.")

        # 3. Analyze schedules (Lower priority)
        morning_meds = [m for m in medicines if m.morning]
        night_meds = [m for m in medicines if m.night]
        
        if len(morning_meds) > 2:
            tips.append("Routine Tip: You have multiple medications scheduled for the morning. Try using a pill organizer and check off each medication on your MediAssist dashboard to avoid duplicate doses.")
            
        if night_meds:
            tips.append("Evening Routine: Consistency is key for night-time medications. Try linking it to an established habit, like brushing your teeth, so you never miss a dose.")
            
        return " | ".join(tips) if tips else "Stay consistent with your medication timing. Track every dose to build healthy compliance routines."

ai_service = AIService()
