from abc import ABC, abstractmethod
import os
from pathlib import Path
from datetime import datetime
from typing import Any

class BaseNotificationService(ABC):
    @abstractmethod
    async def send_notification(
        self, user: Any, medicine: Any, reminder: Any, health_tip: str = None
    ) -> bool:
        pass

class EmailNotificationService(BaseNotificationService):
    def __init__(self):
        # Create output directory for mock emails
        self.output_dir = Path(__file__).parent.parent.parent / "scratch" / "emails"
        self.output_dir.mkdir(parents=True, exist_ok=True)

    async def send_notification(
        self, user: Any, medicine: Any, reminder: Any, health_tip: str = None
    ) -> bool:
        subject = f"MediAssist AI Reminder: Take {medicine.name}"
        instructions = medicine.notes or "Take with a glass of water."
        tip_html = f"<div style='margin-top: 15px; padding: 10px; background-color: #f0fdfa; border-left: 4px solid #14b8a6; color: #0f766e;'><strong>AI Health Tip:</strong> {health_tip}</div>" if health_tip else ""
        
        email_content = f"""
<!DOCTYPE html>
<html>
<head>
    <style>
        body {{ font-family: sans-serif; background-color: #f8fafc; padding: 20px; }}
        .card {{ background-color: #ffffff; border-radius: 12px; padding: 25px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1); max-width: 500px; margin: 0 auto; border-top: 5px solid #14b8a6; }}
        .header {{ font-size: 20px; font-weight: bold; color: #1e293b; margin-bottom: 15px; }}
        .label {{ font-size: 11px; text-transform: uppercase; color: #64748b; font-weight: bold; margin-top: 10px; }}
        .value {{ font-size: 15px; color: #0f172a; font-weight: 600; margin-bottom: 10px; }}
        .footer {{ margin-top: 20px; font-size: 11px; color: #94a3b8; text-align: center; }}
    </style>
</head>
<body>
    <div class="card">
        <div class="header">⏰ Medication Reminder</div>
        <p>Hello {user.username},</p>
        <p>It's time to take your medication:</p>
        
        <div class="label">Medicine Name</div>
        <div class="value">{medicine.name} {f"({medicine.generic_name})" if medicine.generic_name else ""}</div>
        
        <div class="label">Strength / Dosage</div>
        <div class="value">{medicine.strength} • {medicine.dosage}</div>
        
        <div class="label">Schedule Slot</div>
        <div class="value">{reminder.time_slot} ({datetime.now().strftime("%I:%M %p")})</div>
        
        <div class="label">Instructions</div>
        <div class="value">{instructions}</div>
        
        {tip_html}
        
        <p style="margin-top:20px;">Stay healthy,<br>The MediAssist AI Team</p>
    </div>
    <div class="footer">
        Sent by MediAssist AI. Manage your account at <a href="http://localhost:5173">localhost:5173</a>.
    </div>
</body>
</html>
"""
        # Save mock email to a file
        file_path = self.output_dir / f"email_reminder_{reminder.id}.html"
        file_path.write_text(email_content, encoding="utf-8")
        
        # Log delivery
        print(f"[EMAIL NOTIFICATION] Mock HTML email generated for {user.email}: {file_path.name}")
        return True

class DesktopNotificationService(BaseNotificationService):
    async def send_notification(
        self, user: Any, medicine: Any, reminder: Any, health_tip: str = None
    ) -> bool:
        # For desktop notifications, we register them as pending.
        # The frontend will poll /api/reminders/pending-notifications, retrieve this event, 
        # and display it using browser HTML5 Notification API.
        print(f"[DESKTOP NOTIFICATION] Desktop notification queued for {user.username} (Med: {medicine.name})")
        return True

# Dispatcher to route to all active services
class NotificationDispatcher:
    def __init__(self):
        self.services = [
            EmailNotificationService(),
            DesktopNotificationService()
        ]

    async def dispatch(self, user: Any, medicine: Any, reminder: Any, health_tip: str = None):
        for service in self.services:
            try:
                await service.send_notification(user, medicine, reminder, health_tip)
            except Exception as e:
                print(f"[ERROR] Failed to send notification via {service.__class__.__name__}: {e}")

notification_dispatcher = NotificationDispatcher()
