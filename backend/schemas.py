from pydantic import BaseModel

class SuggestRequest(BaseModel):
    required_skill: str
    required_hours: int
