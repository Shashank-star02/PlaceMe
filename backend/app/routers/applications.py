from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from ..database import get_db
from ..deps import get_current_student, require_admin
from .. import models

router = APIRouter(prefix="/applications", tags=["Applications"])

STAGES = ["Applied", "Online test", "Interview", "Offer", "Rejected"]

@router.get("/me")
def my_applications(student=Depends(get_current_student), db: Session = Depends(get_db)):
    rows = (
        db.query(models.Application, models.Job)
        .join(models.Job, models.Application.job_id == models.Job.id)
        .filter(models.Application.student_id == student.id)
        .all()
    )
    return [
        {"application_id": a.id, "job": j.title, "company": j.company,
         "stage": a.stage, "applied_at": a.applied_at}
        for a, j in rows
    ]

@router.get("/job/{job_id}")
def applicants(job_id: int, admin=Depends(require_admin), db: Session = Depends(get_db)):
    rows = (
        db.query(models.Application, models.Student)
        .join(models.Student, models.Application.student_id == models.Student.id)
        .filter(models.Application.job_id == job_id)
        .all()
    )
    return [
        {"application_id": a.id, "name": s.name, "email": s.email,
         "percentage": s.percentage, "stage": a.stage,
         "linkedin": s.linkedin_url if s.show_linkedin else None,
         "instagram": s.instagram_url if s.show_instagram else None}
        for a, s in rows
    ]

@router.patch("/{application_id}/stage")
def update_stage(application_id: int, stage: str,
                 admin=Depends(require_admin), db: Session = Depends(get_db)):
    if stage not in STAGES:
        raise HTTPException(status_code=400, detail=f"Stage must be one of {STAGES}")
    app_row = db.get(models.Application, application_id)
    if not app_row:
        raise HTTPException(status_code=404, detail="Application not found")
    app_row.stage = stage
    db.commit()
    return {"message": f"Moved to {stage}"}