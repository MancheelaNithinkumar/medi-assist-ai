import asyncio
from datetime import date, datetime
import app.core.config
from app.database.mongodb import db_manager
from app.schemas.user import UserCreate
from app.schemas.medicine import MedicineCreate
from app.schemas.reminder import ReminderStatusUpdate
from app.services.auth import auth_service
from app.services.medicine import medicine_service
from app.services.scheduler import process_reminders_for_slot
from app.repositories.reminder import reminder_repository

async def run_scheduler_tests():
    print("[START] Starting MediAssist AI Scheduler & Notification Integration Tests...")
    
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
    print("[OK] Database schemas compiled successfully.")

    # 2. Setup user and medicine
    print("[TEST] Registering user...")
    user_in = UserCreate(
        username="scheduleruser",
        email="scheduler@example.com",
        password="testpassword"
    )
    user = await auth_service.register_user(db, user_in)
    
    print("[TEST] Adding morning medication...")
    med_in = MedicineCreate(
        name="Lisinopril",
        generic_name="Zestril",
        strength="10mg",
        dosage="1 pill",
        morning=True,      # Morning dose active
        afternoon=False,
        night=False,
        before_food=True,
        after_food=False,
        start_date=date.today(),
        end_date=None,
        notes="Take with water."
    )
    medicine = await medicine_service.create_medicine(db, user_id=user.id, obj_in=med_in)
    
    # 3. Simulate APScheduler triggering "Morning" dispatches
    print("[TEST] Simulating APScheduler check for 'Morning' slot...")
    await process_reminders_for_slot(db, target_date=date.today(), slot="Morning")

    # 4. Verify ReminderLog creation
    print("[TEST] Verifying reminder logs...")
    history = await reminder_repository.get_history(db, user_id=user.id)
    assert len(history) == 1
    reminder = history[0]
    assert reminder.medicine_id == medicine.id
    assert reminder.time_slot == "Morning"
    assert reminder.status == "Sent"
    assert reminder.notification_sent is False
    print("[OK] Reminder log verified.")

    # 5. Verify pending notifications endpoints
    print("[TEST] Checking pending notifications queue...")
    pending = await reminder_repository.get_pending_notifications(db, user_id=user.id)
    assert len(pending) == 1
    assert pending[0].id == reminder.id
    
    # Acknowledge notification via update
    await reminder_repository.update(db, id=reminder.id, obj_in={"notification_sent": True})
    
    # Verify queue is now empty
    pending_after = await reminder_repository.get_pending_notifications(db, user_id=user.id)
    assert len(pending_after) == 0
    print("[OK] Notification acknowledgment verified.")

    # 6. Verify status update workflow
    print("[TEST] Updating reminder status to 'Taken'...")
    await reminder_repository.update(db, id=reminder.id, obj_in={
        "status": "Taken",
        "status_updated_at": datetime.now()
    })
    
    # Verify update
    history_updated = await reminder_repository.get_history(db, user_id=user.id)
    assert history_updated[0].status == "Taken"
    assert history_updated[0].status_updated_at is not None
    print("[OK] Reminder status update verified.")

    # Clean up test database safely
    if db_manager.client:
        await db_manager.client.drop_database(TEST_DATABASE_NAME)
    else:
        await db.drop_database()
    db_manager.close()
    print("\n[SUCCESS] ALL SCHEDULER AND REMINDER TESTS PASSED SUCCESSFULLY!")

if __name__ == "__main__":
    asyncio.run(run_scheduler_tests())
