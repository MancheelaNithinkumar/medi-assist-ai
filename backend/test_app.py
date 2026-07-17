import asyncio
from datetime import date
import app.core.config
from app.database.mongodb import db_manager
from app.schemas.user import UserCreate
from app.schemas.medicine import MedicineCreate, MedicineUpdate
from app.services.auth import auth_service
from app.services.medicine import medicine_service

async def run_tests():
    print("[START] Starting MediAssist AI MongoDB & Service Tests...")
    
    # Override database name to a testing database
    TEST_DATABASE_NAME = "mediassist_test_db"
    
    # Establish connection
    db_manager.connect()
    # Switch instance context to the testing database if using a real connection
    if db_manager.client:
        db_manager.db = db_manager.client[TEST_DATABASE_NAME]
    db = db_manager.db
    
    # Purge old test data
    print("[TEST] Cleaning test collection records...")
    await db.users.drop()
    await db.medicines.drop()
    await db.reminder_logs.drop()
    
    # Re-build indexes
    await db_manager.create_indexes()
    
    # 2. Test User Registration
    print("\n[TEST] Testing User Registration Service...")
    user_in = UserCreate(
        username="testuser",
        email="testuser@example.com",
        password="securepassword123"
    )
    user = await auth_service.register_user(db, user_in)
    assert user.username == "testuser"
    assert user.email == "testuser@example.com"
    print("[OK] User registration passed.")

    # 3. Test Authentication
    print("[TEST] Testing Authentication Service...")
    auth_success = await auth_service.authenticate_user(db, "testuser", "securepassword123")
    assert auth_success is not None
    assert auth_success.id == user.id
    
    auth_fail = await auth_service.authenticate_user(db, "testuser", "wrongpassword")
    assert auth_fail is None
    print("[OK] Authentication verification passed.")

    # 4. Test Medicine Creation
    print("\n[TEST] Testing Medicine Creation Service...")
    med_in = MedicineCreate(
        name="Amoxicillin",
        generic_name="Moxatag",
        strength="500mg",
        dosage="1 capsule",
        morning=True,
        afternoon=False,
        night=True,
        before_food=False,
        after_food=True,
        start_date=date.today(),
        end_date=None,
        notes="Finish entire bottle to prevent resistance."
    )
    medicine = await medicine_service.create_medicine(db, user_id=user.id, obj_in=med_in)
    assert medicine.name == "Amoxicillin"
    assert medicine.generic_name == "Moxatag"
    assert medicine.morning is True
    assert medicine.after_food is True
    assert medicine.user_id == user.id
    print("[OK] Medicine creation passed.")

    # 5. Test Medicine Retrieval
    print("[TEST] Testing Medicine Query Service...")
    meds = await medicine_service.get_medicines(db, user_id=user.id)
    assert len(meds) == 1
    assert meds[0].id == medicine.id
    
    fetched_med = await medicine_service.get_medicine_by_id(db, user_id=user.id, id=medicine.id)
    assert fetched_med.name == "Amoxicillin"
    print("[OK] Medicine queries passed.")

    # 6. Test Medicine Update
    print("[TEST] Testing Medicine Update Service...")
    med_update = MedicineUpdate(
        strength="875mg",
        afternoon=True
    )
    updated_med = await medicine_service.update_medicine(db, user_id=user.id, id=medicine.id, obj_in=med_update)
    assert updated_med.strength == "875mg"
    assert updated_med.afternoon is True
    assert updated_med.morning is True  # preserved
    print("[OK] Medicine updates passed.")

    # 7. Test Dashboard Summary Computation
    print("[TEST] Testing Dashboard Summary Logic...")
    today_meds = await medicine_service.get_today_medicines(db, user_id=user.id, ref_date=date.today())
    assert len(today_meds) == 1
    assert today_meds[0].afternoon is True
    
    # Test AI health tip generation
    from app.services.ai import ai_service
    tip = ai_service.generate_health_tip(today_meds)
    print(f"   [AI Health Tip Generated]: '{tip}'")
    assert "complete the full course of your antibiotic" in tip.lower()
    
    # Test AI health tip generation for paracetamol
    from app.schemas.medicine import MedicineResponse
    from datetime import datetime
    # Create a mock paracetamol medicine object
    mock_para = MedicineResponse(
        id="mockid123",
        user_id=user.id,
        name="Paracetamol",
        strength="500mg",
        dosage="1 tablet",
        morning=True,
        afternoon=False,
        night=False,
        before_food=False,
        after_food=False,
        start_date=date.today(),
        created_at=datetime.now(),
        updated_at=datetime.now()
    )
    para_tip = ai_service.generate_health_tip([mock_para])
    print(f"   [AI Health Tip Generated for Paracetamol]: '{para_tip}'")
    assert "do not exceed 4,000mg in 24 hours" in para_tip.lower()
    
    print("[OK] Dashboard business logic tests passed.")

    # 8. Test Medicine Deletion
    print("\n[TEST] Testing Medicine Deletion Service...")
    deleted_med = await medicine_service.delete_medicine(db, user_id=user.id, id=medicine.id)
    assert deleted_med.id == medicine.id
    
    meds_after_delete = await medicine_service.get_medicines(db, user_id=user.id)
    assert len(meds_after_delete) == 0
    print("[OK] Medicine deletion passed.")

    # Clean up test database safely
    if db_manager.client:
        await db_manager.client.drop_database(TEST_DATABASE_NAME)
    else:
        await db.drop_database()
    db_manager.close()
    print("\n[SUCCESS] ALL BACKEND COMPILER AND INTEGRATION TESTS PASSED SUCCESSFULLY!")

if __name__ == "__main__":
    asyncio.run(run_tests())
