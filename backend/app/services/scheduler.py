from datetime import date, datetime
from motor.motor_asyncio import AsyncIOMotorDatabase
from app.database.mongodb import db_manager
from app.repositories.user import user_repository
from app.repositories.reminder import reminder_repository
from app.services.medicine import medicine_service
from app.services.notifications import notification_dispatcher
from app.services.ai import ai_service
from apscheduler.schedulers.background import BackgroundScheduler
import asyncio
import traceback

# Configuration for standard reminder time slots
SLOT_HOURS = {
    "Morning": 8,
    "Afternoon": 13,
    "Night": 20
}

async def process_reminders_for_slot(db: AsyncIOMotorDatabase, target_date: date, slot: str):
    """
    Checks all active medicines across all users for a given time slot and date,
    creates reminder logs, and sends notifications.
    """
    print(f"[SCHEDULER] Processing reminders for slot '{slot}' on {target_date}...")
    
    # 1. Fetch all active users
    users = await user_repository.get_multi(db, limit=1000) # Fetch up to 1000 users
    
    for user in users:
        try:
            # 2. Fetch user's active medicines for today
            active_meds = await medicine_service.get_today_medicines(db, user_id=user.id, ref_date=target_date)
            
            # Filter medicines that are scheduled for this slot
            for med in active_meds:
                is_scheduled = False
                if slot == "Morning" and med.morning:
                    is_scheduled = True
                elif slot == "Afternoon" and med.afternoon:
                    is_scheduled = True
                elif slot == "Night" and med.night:
                    is_scheduled = True
                    
                if not is_scheduled:
                    continue
                
                # 3. Check if a reminder log already exists for this slot, medicine, and date
                exists = await reminder_repository.check_exists(
                    db, user_id=user.id, medicine_id=med.id, scheduled_date=target_date, time_slot=slot
                )
                
                if not exists:
                    # 4. Create reminder log
                    log_data = {
                        "user_id": user.id,
                        "medicine_id": med.id,
                        "time_slot": slot,
                        "status": "Sent", # Status transitions to Sent once dispatched
                        "scheduled_date": target_date,
                        "sent_at": datetime.now(),
                        "notification_sent": False # Marked True after user views/acknowledges it
                    }
                    
                    reminder_log = await reminder_repository.create(db, obj_in=log_data)
                    
                    # 5. Generate custom health tip
                    health_tip = ai_service.generate_health_tip([med])
                    
                    # 6. Dispatch notifications
                    await notification_dispatcher.dispatch(user, med, reminder_log, health_tip)
                    
        except Exception as e:
            print(f"[ERROR] Failed to process reminders for user {user.username}: {e}")
            traceback.print_exc()

def run_async_task(coro):
    """
    Helper to run an async coroutine inside a synchronous background scheduler thread.
    """
    try:
        loop = asyncio.get_event_loop()
    except RuntimeError:
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
        
    if loop.is_running():
        # Schedule the task on the running loop
        asyncio.run_coroutine_threadsafe(coro, loop)
    else:
        loop.run_until_complete(coro)

async def check_current_time_and_trigger():
    """
    Checks the current hour and minute. If it matches a configured slot,
    triggers dispatches.
    """
    now = datetime.now()
    current_hour = now.hour
    current_minute = now.minute
    
    matched_slot = None
    for slot_name, target_hour in SLOT_HOURS.items():
        # Match exact target hour and first minute (e.g. 08:00 - 08:01)
        if current_hour == target_hour and current_minute == 0:
            matched_slot = slot_name
            break
            
    if matched_slot:
        db_manager.connect()
        db = db_manager.db
        try:
            await process_reminders_for_slot(db, target_date=date.today(), slot=matched_slot)
        except Exception as e:
            print(f"[SCHEDULER ERROR] Failed processing reminders: {e}")
    else:
        # Optional logging for keep-alive checks
        pass

def scheduler_tick():
    """
    Wrapper called by APScheduler background thread.
    """
    run_async_task(check_current_time_and_trigger())

# Global scheduler instance
scheduler = BackgroundScheduler()

def start_scheduler():
    if not scheduler.running:
        # Run every minute
        scheduler.add_job(scheduler_tick, 'cron', minute='*')
        scheduler.start()
        print("[SCHEDULER] APScheduler background engine started successfully.")

def stop_scheduler():
    if scheduler.running:
        scheduler.shutdown()
        print("[SCHEDULER] APScheduler background engine shut down.")
