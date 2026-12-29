from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import or_

from ..database import get_db
from ..deps import require_admin
from .. import models

router = APIRouter(prefix="/students", tags=["Students"])


@router.get("")
def list_students(
    admin=Depends(require_admin),
    db: Session = Depends(get_db)
):
    students = (
        db.query(models.Student)
        .filter(models.Student.role == "student")
        .order_by(models.Student.id.desc())
        .all()
    )

    result = []

    for student in students:
        application_count = (
            db.query(models.Application)
            .filter_by(student_id=student.id)
            .count()
        )

        result.append({
            "id": student.id,
            "name": student.name,
            "email": student.email,
            "percentage": student.percentage,
            "backlogs": student.backlogs,
            "applications": application_count
        })

    return result


@router.delete("/all")
def delete_all_students(
    admin=Depends(require_admin),
    db: Session = Depends(get_db)
):
    try:
        # Select only accounts with the student role.
        student_ids = [
            row[0]
            for row in db.query(models.Student.id)
            .filter(models.Student.role == "student")
            .all()
        ]

        if not student_ids:
            return {
                "message": "No registered students found.",
                "deleted_students": 0
            }

        # Find comments written by the students being deleted.
        comment_ids = [
            row[0]
            for row in db.query(models.Comment.id)
            .filter(models.Comment.student_id.in_(student_ids))
            .all()
        ]

        # Delete replies and likes made by students, including
        # replies and likes attached to comments being deleted.
        db.query(models.CommentReply).filter(
            or_(
                models.CommentReply.student_id.in_(student_ids),
                models.CommentReply.comment_id.in_(comment_ids)
            )
        ).delete(synchronize_session=False)

        db.query(models.CommentLike).filter(
            or_(
                models.CommentLike.student_id.in_(student_ids),
                models.CommentLike.comment_id.in_(comment_ids)
            )
        ).delete(synchronize_session=False)

        # Delete comments written by the students.
        db.query(models.Comment).filter(
            models.Comment.student_id.in_(student_ids)
        ).delete(synchronize_session=False)

        # Find assessment attempts made by the students.
        attempt_ids = [
            row[0]
            for row in db.query(models.AssessmentAttempt.id)
            .filter(
                models.AssessmentAttempt.student_id.in_(student_ids)
            )
            .all()
        ]

        # Delete answers before deleting their assessment attempts.
        if attempt_ids:
            db.query(models.AssessmentAnswer).filter(
                models.AssessmentAnswer.attempt_id.in_(attempt_ids)
            ).delete(synchronize_session=False)

            db.query(models.AssessmentAttempt).filter(
                models.AssessmentAttempt.id.in_(attempt_ids)
            ).delete(synchronize_session=False)

        # Delete placement applications.
        db.query(models.Application).filter(
            models.Application.student_id.in_(student_ids)
        ).delete(synchronize_session=False)

        # Keep interviews, but remove their student assignment.
        db.query(models.Interview).filter(
            models.Interview.student_id.in_(student_ids)
        ).update(
            {models.Interview.student_id: None},
            synchronize_session=False
        )

        # Keep announcements, but remove student author references.
        db.query(models.Announcement).filter(
            models.Announcement.author_id.in_(student_ids)
        ).update(
            {models.Announcement.author_id: None},
            synchronize_session=False
        )

        # Delete only student accounts. Admin accounts are not selected.
        deleted_count = (
            db.query(models.Student)
            .filter(
                models.Student.id.in_(student_ids),
                models.Student.role == "student"
            )
            .delete(synchronize_session=False)
        )

        db.commit()

        return {
            "message": "All student accounts and associated records deleted.",
            "deleted_students": deleted_count
        }

    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail=f"Could not delete students: {str(e)}"
        )