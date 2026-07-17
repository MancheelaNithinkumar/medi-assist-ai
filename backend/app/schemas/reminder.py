from datetime import date, datetime
from typing import Optional
from pydantic import BaseModel, field_validator
from app.schemas.medicine import MedicineResponse

from pydantic import model_validator
from typing import Any

class ReminderLogResponse(BaseModel):
    id: str
    user_id: str
    medicine_id: str
    time_slot: str
    status: str
    scheduled_date: date
    sent_at: Optional[datetime] = None
    status_updated_at: Optional[datetime] = None
    notification_sent: bool
    created_at: datetime
    
    medicine: Optional[MedicineResponse] = None

    @model_validator(mode="before")
    @classmethod
    def map_mongo_fields(cls, data: Any) -> Any:
        if isinstance(data, dict):
            if "_id" in data:
                data["id"] = str(data["_id"])
            if "user_id" in data:
                data["user_id"] = str(data["user_id"])
            if "medicine_id" in data:
                data["medicine_id"] = str(data["medicine_id"])
        return data

    class Config:
        from_attributes = True

class ReminderStatusUpdate(BaseModel):
    status: str

    @field_validator('status')
    @classmethod
    def validate_status(cls, v: str) -> str:
        allowed = ["Upcoming", "Sent", "Taken", "Skipped", "Missed"]
        if v not in allowed:
            raise ValueError(f"Status must be one of {allowed}")
        return v
