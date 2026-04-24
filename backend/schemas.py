from pydantic import BaseModel
from typing import Optional

class SuggestRequest(BaseModel):
    required_skill: str
    required_hours: int

class DepartmentUpdate(BaseModel):
    name: str

class ProjectUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None

class MemberUpdate(BaseModel):
    name: Optional[str] = None
    department_id: Optional[int] = None
    company_name: Optional[str] = None
    position_name: Optional[str] = None
    monthly_capacity_hours: Optional[int] = None
    skills: Optional[str] = None
