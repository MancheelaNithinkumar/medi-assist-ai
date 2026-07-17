from datetime import datetime
from typing import List, Dict, Any, Optional
from pydantic import BaseModel, Field, model_validator

class MessageSchema(BaseModel):
    role: str = Field(..., description="Role of the message author (e.g. user, assistant, system)")
    content: str = Field(..., description="Content of the message text")

class ConversationResponse(BaseModel):
    id: str
    conversation_id: str
    user_id: str
    messages: List[MessageSchema] = []
    created_at: datetime
    updated_at: datetime

    @model_validator(mode="before")
    @classmethod
    def map_mongo_id(cls, data: Any) -> Any:
        if isinstance(data, dict):
            if "_id" in data:
                data["id"] = str(data["_id"])
        return data

    class Config:
        from_attributes = True

class ConversationListResponse(BaseModel):
    conversation_id: str
    updated_at: datetime
    last_message: Optional[str] = None
