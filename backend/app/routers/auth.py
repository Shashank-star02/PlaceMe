from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from ..database import get_db
from ..deps import get_current_student
from .. import models, schemas, security

router = APIRouter(prefix="/auth", tags=["Auth"])

@router.post("/signup")
def signup(data: schemas.SignupIn, db: Session = Depends(get_db)):
    if db.query(models.Student).filter_by(email=data.email).first():
        raise HTTPException(status_code=400, detail="Email already registered")
    student = models.Student(
        name=data.name,
        email=data.email,
        password_hash=security.hash_password(data.password),
        percentage=data.percentage,
        backlogs=data.backlogs,
    )
    db.add(student)
    db.commit()
    db.refresh(student)
    return {"id": student.id, "message": "Signup successful"}

@router.post("/login")
def login(data: schemas.LoginIn, db: Session = Depends(get_db)):
    student = db.query(models.Student).filter_by(email=data.email).first()
    if not student or not security.verify_password(data.password, student.password_hash):
        raise HTTPException(status_code=401, detail="Wrong email or password")
    return {"access_token": security.create_token(student.id), "token_type": "bearer"}

@router.get("/me")
def me(student=Depends(get_current_student)):
    return {
        "name": student.name,
        "email": student.email,
        "role": student.role,
        "percentage": student.percentage,
        "backlogs": student.backlogs,
        "linkedin_url": student.linkedin_url or "",
        "instagram_url": student.instagram_url or "",
        "show_linkedin": student.show_linkedin,
        "show_instagram": student.show_instagram,
    }

@router.put("/profile")
def update_profile(data: schemas.ProfileIn, student=Depends(get_current_student), db: Session = Depends(get_db)):
    student.linkedin_url = data.linkedin_url
    student.instagram_url = data.instagram_url
    student.show_linkedin = data.show_linkedin
    student.show_instagram = data.show_instagram
    db.commit()
    return {"message": "Profile saved"}