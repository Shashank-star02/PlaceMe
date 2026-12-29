from datetime import datetime
from pydantic import BaseModel, EmailStr

class SignupIn(BaseModel):
    name: str
    email: EmailStr
    password: str
    percentage: float = 0
    backlogs: int = 0

class LoginIn(BaseModel):
    email: EmailStr
    password: str

class JobIn(BaseModel):
    title: str
    company: str
    location: str = ""
    pay: str = ""
    min_percentage: float = 0
    max_backlogs: int = 0
    deadline: datetime | None = None
class ProfileIn(BaseModel):
    linkedin_url: str = ""
    instagram_url: str = ""
    show_linkedin: bool = True
    show_instagram: bool = False  