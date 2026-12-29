from datetime import datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import get_current_student, require_admin
from .. import models

router = APIRouter(
    prefix="/assessments",
    tags=["Assessments"]
)


# ----------------------------------
# ADMIN: CREATE ASSESSMENT
# ----------------------------------

@router.post("")
def create_assessment(
    data: dict,
    admin=Depends(require_admin),
    db: Session = Depends(get_db)
):
    title = str(data.get("title", "")).strip()
    date_value = data.get("assessment_date")

    if not title or not date_value:
        raise HTTPException(400, "Title and assessment date are required")

    try:
        assessment_date = datetime.fromisoformat(
            str(date_value).replace("Z", "+00:00")
        ).replace(tzinfo=None)
    except ValueError:
        raise HTTPException(400, "Invalid assessment date")

    try:
        duration = int(data.get("duration_minutes", 60))
    except (TypeError, ValueError):
        raise HTTPException(400, "Invalid duration")

    if duration < 1:
        raise HTTPException(400, "Duration must be at least 1 minute")

    assessment = models.Assessment(
        title=title,
        description=str(data.get("description", "")),
        assessment_type=str(data.get("assessment_type", "Online Test")),
        assessment_date=assessment_date,
        duration_minutes=duration,
        link=str(data.get("link", ""))
    )

    db.add(assessment)
    db.commit()
    db.refresh(assessment)

    return {
        "message": "Assessment created",
        "id": assessment.id
    }


# ----------------------------------
# STUDENT: VIEW ASSESSMENTS
# ----------------------------------

@router.get("")
def get_assessments(
    student=Depends(get_current_student),
    db: Session = Depends(get_db)
):
    assessments = (
        db.query(models.Assessment)
        .order_by(models.Assessment.assessment_date.asc())
        .all()
    )

    return [
        {
            "id": a.id,
            "title": a.title,
            "description": a.description,
            "assessment_type": a.assessment_type,
            "assessment_date": a.assessment_date.isoformat(),
            "duration_minutes": a.duration_minutes,
            "link": a.link
        }
        for a in assessments
    ]


# ----------------------------------
# ADMIN: VIEW ALL ASSESSMENTS
# ----------------------------------

@router.get("/admin")
def get_all_assessments(
    admin=Depends(require_admin),
    db: Session = Depends(get_db)
):
    assessments = (
        db.query(models.Assessment)
        .order_by(models.Assessment.assessment_date.asc())
        .all()
    )

    return [
        {
            "id": a.id,
            "title": a.title,
            "description": a.description,
            "assessment_type": a.assessment_type,
            "assessment_date": a.assessment_date.isoformat(),
            "duration_minutes": a.duration_minutes,
            "link": a.link
        }
        for a in assessments
    ]


# ----------------------------------
# ADMIN: ADD MCQ QUESTION
# ----------------------------------

@router.post("/{assessment_id}/questions")
def add_question(
    assessment_id: int,
    data: dict,
    admin=Depends(require_admin),
    db: Session = Depends(get_db)
):
    assessment = db.get(models.Assessment, assessment_id)

    if not assessment:
        raise HTTPException(404, "Assessment not found")

    question_text = str(data.get("question", "")).strip()

    options = {
        "A": str(data.get("option_a", "")).strip(),
        "B": str(data.get("option_b", "")).strip(),
        "C": str(data.get("option_c", "")).strip(),
        "D": str(data.get("option_d", "")).strip()
    }

    correct = str(data.get("correct_option", "")).upper().strip()

    if not question_text or not all(options.values()):
        raise HTTPException(400, "Question and all four options are required")

    if correct not in ["A", "B", "C", "D"]:
        raise HTTPException(400, "Correct option must be A, B, C or D")

    try:
        marks = int(data.get("marks", 1))
    except (TypeError, ValueError):
        raise HTTPException(400, "Invalid marks")

    if marks < 1:
        raise HTTPException(400, "Marks must be at least 1")

    question = models.AssessmentQuestion(
        assessment_id=assessment_id,
        question=question_text,
        option_a=options["A"],
        option_b=options["B"],
        option_c=options["C"],
        option_d=options["D"],
        correct_option=correct,
        marks=marks
    )

    db.add(question)
    db.commit()
    db.refresh(question)

    return {
        "message": "Question added",
        "id": question.id
    }


# ----------------------------------
# STUDENT: VIEW QUESTIONS
# Correct answers are NEVER returned
# ----------------------------------

@router.get("/{assessment_id}/questions")
def get_questions(
    assessment_id: int,
    student=Depends(get_current_student),
    db: Session = Depends(get_db)
):
    assessment = db.get(models.Assessment, assessment_id)

    if not assessment:
        raise HTTPException(404, "Assessment not found")

    questions = (
        db.query(models.AssessmentQuestion)
        .filter(
            models.AssessmentQuestion.assessment_id == assessment_id
        )
        .order_by(models.AssessmentQuestion.id.asc())
        .all()
    )

    return [
        {
            "id": q.id,
            "question": q.question,
            "option_a": q.option_a,
            "option_b": q.option_b,
            "option_c": q.option_c,
            "option_d": q.option_d,
            "marks": q.marks
        }
        for q in questions
    ]


# ----------------------------------
# STUDENT: START ASSESSMENT
# ----------------------------------

@router.post("/{assessment_id}/start")
def start_assessment(
    assessment_id: int,
    student=Depends(get_current_student),
    db: Session = Depends(get_db)
):
    assessment = db.get(models.Assessment, assessment_id)

    if not assessment:
        raise HTTPException(404, "Assessment not found")

    questions = (
        db.query(models.AssessmentQuestion)
        .filter(
            models.AssessmentQuestion.assessment_id == assessment_id
        )
        .count()
    )

    if questions == 0:
        raise HTTPException(400, "This assessment has no questions yet")

    existing = (
        db.query(models.AssessmentAttempt)
        .filter(
            models.AssessmentAttempt.assessment_id == assessment_id,
            models.AssessmentAttempt.student_id == student.id
        )
        .first()
    )

    if existing:
        if existing.status == "Submitted":
            raise HTTPException(400, "You have already submitted this assessment")

        return {
            "message": "Assessment already started",
            "attempt_id": existing.id,
            "started_at": existing.started_at.isoformat()
        }

    attempt = models.AssessmentAttempt(
        assessment_id=assessment_id,
        student_id=student.id,
        score=0,
        total_marks=0,
        status="In Progress",
        started_at=datetime.utcnow()
    )

    db.add(attempt)
    db.commit()
    db.refresh(attempt)

    return {
        "message": "Assessment started",
        "attempt_id": attempt.id,
        "started_at": attempt.started_at.isoformat()
    }


# ----------------------------------
# STUDENT: SUBMIT ANSWERS
# Server calculates score
# ----------------------------------

@router.post("/attempts/{attempt_id}/submit")
def submit_assessment(
    attempt_id: int,
    data: dict,
    student=Depends(get_current_student),
    db: Session = Depends(get_db)
):
    attempt = db.get(models.AssessmentAttempt, attempt_id)

    if not attempt or attempt.student_id != student.id:
        raise HTTPException(404, "Assessment attempt not found")

    if attempt.status == "Submitted":
        raise HTTPException(400, "Assessment already submitted")

    assessment = db.get(models.Assessment, attempt.assessment_id)

    if not assessment:
        raise HTTPException(404, "Assessment not found")

    elapsed = datetime.utcnow() - attempt.started_at
    allowed = timedelta(minutes=assessment.duration_minutes)

    if elapsed > allowed:
        raise HTTPException(400, "Assessment time has expired")

    answers = data.get("answers", [])

    if not isinstance(answers, list):
        raise HTTPException(400, "Answers must be a list")

    questions = (
        db.query(models.AssessmentQuestion)
        .filter(
            models.AssessmentQuestion.assessment_id == attempt.assessment_id
        )
        .all()
    )

    question_map = {q.id: q for q in questions}

    if not questions:
        raise HTTPException(400, "Assessment has no questions")

    submitted_ids = set()
    score = 0
    total_marks = sum(q.marks for q in questions)

    try:
        for answer in answers:
            question_id = int(answer.get("question_id"))
            selected = str(answer.get("selected_option", "")).upper().strip()

            if question_id in submitted_ids:
                raise HTTPException(400, "Duplicate question answer")

            submitted_ids.add(question_id)

            question = question_map.get(question_id)

            if not question:
                raise HTTPException(400, "Invalid question")

            if selected not in ["A", "B", "C", "D"]:
                raise HTTPException(400, "Invalid selected option")

            is_correct = selected == question.correct_option
            awarded = question.marks if is_correct else 0
            score += awarded

            db.add(
                models.AssessmentAnswer(
                    attempt_id=attempt.id,
                    question_id=question.id,
                    selected_option=selected,
                    is_correct=is_correct,
                    marks_awarded=awarded
                )
            )

        attempt.score = score
        attempt.total_marks = total_marks
        attempt.status = "Submitted"
        attempt.submitted_at = datetime.utcnow()

        db.commit()

    except Exception:
        db.rollback()
        raise

    return {
        "message": "Assessment submitted successfully",
        "score": score,
        "total_marks": total_marks,
        "status": "Submitted"
    }


# ----------------------------------
# STUDENT: VIEW OWN RESULTS
# ----------------------------------

@router.get("/results")
def student_results(
    student=Depends(get_current_student),
    db: Session = Depends(get_db)
):
    attempts = (
        db.query(models.AssessmentAttempt)
        .filter(
            models.AssessmentAttempt.student_id == student.id,
            models.AssessmentAttempt.status == "Submitted"
        )
        .order_by(models.AssessmentAttempt.submitted_at.desc())
        .all()
    )

    results = []

    for attempt in attempts:
        assessment = db.get(models.Assessment, attempt.assessment_id)

        results.append({
            "attempt_id": attempt.id,
            "assessment_id": attempt.assessment_id,
            "assessment_title": assessment.title if assessment else "Deleted assessment",
            "score": attempt.score,
            "total_marks": attempt.total_marks,
            "submitted_at": (
                attempt.submitted_at.isoformat()
                if attempt.submitted_at else None
            )
        })

    return results


# ----------------------------------
# ADMIN: VIEW ALL STUDENT RESULTS
# ----------------------------------

@router.get("/admin/results")
def admin_results(
    admin=Depends(require_admin),
    db: Session = Depends(get_db)
):
    attempts = (
        db.query(models.AssessmentAttempt)
        .filter(models.AssessmentAttempt.status == "Submitted")
        .order_by(models.AssessmentAttempt.submitted_at.desc())
        .all()
    )

    results = []

    for attempt in attempts:
        student = db.get(models.Student, attempt.student_id)
        assessment = db.get(models.Assessment, attempt.assessment_id)

        results.append({
            "attempt_id": attempt.id,
            "student_id": attempt.student_id,
            "student_name": student.name if student else "Unknown",
            "student_email": student.email if student else "",
            "assessment_id": attempt.assessment_id,
            "assessment_title": assessment.title if assessment else "Deleted assessment",
            "score": attempt.score,
            "total_marks": attempt.total_marks,
            "submitted_at": (
                attempt.submitted_at.isoformat()
                if attempt.submitted_at else None
            )
        })

    return results


# ----------------------------------
# ADMIN: DELETE ASSESSMENT
# ----------------------------------

@router.delete("/{assessment_id}")
def delete_assessment(
    assessment_id: int,
    admin=Depends(require_admin),
    db: Session = Depends(get_db)
):
    assessment = db.get(models.Assessment, assessment_id)

    if not assessment:
        raise HTTPException(404, "Assessment not found")

    attempts = (
        db.query(models.AssessmentAttempt)
        .filter(models.AssessmentAttempt.assessment_id == assessment_id)
        .all()
    )

    for attempt in attempts:
        db.query(models.AssessmentAnswer).filter(
            models.AssessmentAnswer.attempt_id == attempt.id
        ).delete(synchronize_session=False)

        db.delete(attempt)

    db.query(models.AssessmentQuestion).filter(
        models.AssessmentQuestion.assessment_id == assessment_id
    ).delete(synchronize_session=False)

    db.delete(assessment)
    db.commit()

    return {"message": "Assessment deleted"}