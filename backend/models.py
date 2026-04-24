from typing import Optional
from sqlmodel import SQLModel, Field

class Department(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    name: str

class Member(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    name: str
    department_id: int
    company_name: str = ""
    position_name: str = ""
    monthly_capacity_hours: int = 160
    skills: str = ""

class Project(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    name: str
    description: str = ""

class Assignment(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    member_id: int
    project_id: int
    role: str
    hours_per_month: int
