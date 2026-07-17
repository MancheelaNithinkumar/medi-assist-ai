from datetime import date, datetime
from typing import Optional
from pydantic import BaseModel, Field, field_validator

class MedicineBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    generic_name: Optional[str] = Field(None, max_length=100)
    strength: str = Field(..., min_length=1, max_length=50) # e.g. "500mg"
    dosage: str = Field(..., min_length=1, max_length=50) # e.g. "1 tablet"
    
    # Schedule frequency indicators
    morning: bool = False
    afternoon: bool = False
    night: bool = False
    
    # Relationship to food
    before_food: bool = False
    after_food: bool = False
    
    # Active dates
    start_date: date
    end_date: Optional[date] = None
    
    notes: Optional[str] = None

    @field_validator('end_date')
    @classmethod
    def validate_dates(cls, v: Optional[date], info) -> Optional[date]:
        if v and 'start_date' in info.data and v < info.data['start_date']:
            raise ValueError('end_date must be on or after start_date')
        return v

    @field_validator('after_food')
    @classmethod
    def validate_food_relation(cls, v: bool, info) -> bool:
        if v and info.data.get('before_food'):
            raise ValueError('medicine cannot be both before food and after food')
        return v

class MedicineCreate(MedicineBase):
    pass

class MedicineUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=100)
    generic_name: Optional[str] = Field(None, max_length=100)
    strength: Optional[str] = Field(None, min_length=1, max_length=50)
    dosage: Optional[str] = Field(None, min_length=1, max_length=50)
    
    morning: Optional[bool] = None
    afternoon: Optional[bool] = None
    night: Optional[bool] = None
    
    before_food: Optional[bool] = None
    after_food: Optional[bool] = None
    
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    
    notes: Optional[str] = None

from pydantic import model_validator
from typing import Any

class MedicineResponse(MedicineBase):
    id: str
    user_id: str
    created_at: datetime
    updated_at: datetime

    @model_validator(mode="before")
    @classmethod
    def map_mongo_fields(cls, data: Any) -> Any:
        if isinstance(data, dict):
            if "_id" in data:
                data["id"] = str(data["_id"])
            if "user_id" in data:
                data["user_id"] = str(data["user_id"])
        return data

    class Config:
        from_attributes = True

# For the Dashboard API responses
class DashboardSummary(BaseModel):
    today_medicines: list[MedicineResponse]
    upcoming_reminder: Optional[dict] = None # e.g. {"medicine_name": "...", "time": "Evening", "dosage": "..."}
    quick_actions: list[dict]
    ai_health_tip: str
    recent_activity: list[dict]
