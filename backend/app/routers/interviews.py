from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import get_current_student, require_admin
from .. import models

router = APIRouter(
    prefix="/interviews",
    tags=["Interviews"]
)


# ADMIN: SCHEDULE INTERVIEW

@router.post("")
def create_interview(
    data: dict,
    admin=Depends(require_admin),
    db: Session = Depends(get_db)
):
    title = str(data.get("title", "")).strip()
    company = str(data.get("company", "")).strip()
    date_value = data.get("interview_date")

    if not title or not company or not date_value:
        raise HTTPException(
            400,
            "Title, company and interview date are required"
        )

    try:
        interview_date = datetime.fromisoformat(
            str(date_value).replace("Z", "+00:00")
        )
    except ValueError:
        raise HTTPException(400, "Invalid interview date")

    student_id = data.get("student_id")
    job_id = data.get("job_id")

    if student_id is not None and not db.get(models.Student, student_id):
        raise HTTPException(404, "Student not found")

    if job_id is not None and not db.get(models.Job, job_id):
        raise HTTPException(404, "Job not found")

    interview = models.Interview(
        title=title,
        company=company,
        interview_date=interview_date,
        venue=str(data.get("venue", "")),
        meeting_link=str(data.get("meeting_link", "")),
        student_id=student_id,
        job_id=job_id
    )

    db.add(interview)
    db.commit()
    db.refresh(interview)

    return {
        "message": "Interview scheduled",
        "id": interview.id
    }


# STUDENT: VIEW INTERVIEWS

@router.get("")
def get_interviews(
    student=Depends(get_current_student),
    db: Session = Depends(get_db)
):
    interviews = (
        db.query(models.Interview)
        .filter(
            (models.Interview.student_id == student.id) |
            (models.Interview.student_id.is_(None))
        )
        .order_by(models.Interview.interview_date.asc())
        .all()
    )

    return [
        {
            "id": i.id,
            "title": i.title,
            "company": i.company,
            "interview_date": i.interview_date.isoformat(),
            "venue": i.venue,
            "meeting_link": i.meeting_link,
            "job_id": i.job_id
        }
        for i in interviews
    ]


# ADMIN: VIEW ALL INTERVIEWS

@router.get("/admin")
def get_all_interviews(
    admin=Depends(require_admin),
    db: Session = Depends(get_db)
):
    interviews = (
        db.query(models.Interview)
        .order_by(models.Interview.interview_date.asc())
        .all()
    )

    return [
        {
            "id": i.id,
            "title": i.title,
            "company": i.company,
            "interview_date": i.interview_date.isoformat(),
            "venue": i.venue,
            "meeting_link": i.meeting_link,
            "student_id": i.student_id,
            "job_id": i.job_id
        }
        for i in interviews
    ]


# ADMIN: DELETE INTERVIEW

@router.delete("/{interview_id}")
def delete_interview(
    interview_id: int,
    admin=Depends(require_admin),
    db: Session = Depends(get_db)
):
    interview = db.get(models.Interview, interview_id)

    if not interview:
        raise HTTPException(404, "Interview not found")

    db.delete(interview)
    db.commit()

    return {"message": "Interview deleted"}