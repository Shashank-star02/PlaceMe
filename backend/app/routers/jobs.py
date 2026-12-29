from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from ..database import get_db
from ..deps import get_current_student, require_admin
from .. import models, schemas

router = APIRouter(prefix="/jobs", tags=["Jobs"])

def check_eligibility(student, job):
    reasons = []
    if student.percentage < job.min_percentage:
        reasons.append(f"Needs {job.min_percentage}%, you have {student.percentage}%")
    if student.backlogs > job.max_backlogs:
        reasons.append(f"Allowed backlogs: {job.max_backlogs}, you have {student.backlogs}")
    if not job.is_open or (job.deadline and job.deadline < datetime.utcnow()):
        reasons.append("Applications are closed")
    return {"eligible": not reasons, "reasons": reasons}

@router.post("")
def create_job(data: schemas.JobIn, admin=Depends(require_admin), db: Session = Depends(get_db)):
    job = models.Job(**data.model_dump())
    db.add(job)
    db.commit()
    db.refresh(job)
    return {"id": job.id, "message": "Job created"}

@router.get("")
def list_jobs(student=Depends(get_current_student), db: Session = Depends(get_db)):
    applied = {a.job_id for a in db.query(models.Application).filter_by(student_id=student.id)}
    result = []
    for j in db.query(models.Job).all():
        result.append({
            "id": j.id, "title": j.title, "company": j.company,
            "location": j.location, "pay": j.pay,
            "applied": j.id in applied,
            **check_eligibility(student, j),
        })
    return result

@router.post("/{job_id}/apply")
def apply(job_id: int, student=Depends(get_current_student), db: Session = Depends(get_db)):
    job = db.get(models.Job, job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    if db.query(models.Application).filter_by(student_id=student.id, job_id=job_id).first():
        raise HTTPException(status_code=400, detail="Already applied")
    check = check_eligibility(student, job)
    if not check["eligible"]:
        raise HTTPException(status_code=400, detail=check["reasons"])
    db.add(models.Application(student_id=student.id, job_id=job_id))
    db.commit()
    return {"message": "Application sent"}