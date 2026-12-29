from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import get_current_student, require_admin
from .. import models

router = APIRouter(
    prefix="/announcements",
    tags=["Announcements"]
)


# 1. ADMIN CREATES ANNOUNCEMENT

@router.post("")
def create_announcement(
    data: dict,
    admin=Depends(require_admin),
    db: Session = Depends(get_db)
):
    title = str(data.get("title", "")).strip()
    content = str(data.get("content", "")).strip()

    if not title or not content:
        raise HTTPException(
            status_code=400,
            detail="Title and content are required"
        )

    announcement = models.Announcement(
        title=title,
        content=content,
        author_id=admin.id
    )

    db.add(announcement)
    db.commit()
    db.refresh(announcement)

    return {
        "message": "Announcement created",
        "id": announcement.id
    }


# 2. STUDENTS VIEW ANNOUNCEMENTS

@router.get("")
def get_announcements(
    student=Depends(get_current_student),
    db: Session = Depends(get_db)
):
    announcements = (
        db.query(models.Announcement)
        .order_by(models.Announcement.created_at.desc())
        .all()
    )

    return [
        {
            "id": a.id,
            "title": a.title,
            "content": a.content,
            "author_id": a.author_id,
            "created_at": a.created_at.isoformat()
        }
        for a in announcements
    ]


# 3. STUDENTS COMMENT ON ANNOUNCEMENTS

@router.post("/{announcement_id}/comments")
def add_comment(
    announcement_id: int,
    data: dict,
    student=Depends(get_current_student),
    db: Session = Depends(get_db)
):
    announcement = db.get(
        models.Announcement,
        announcement_id
    )

    if not announcement:
        raise HTTPException(404, "Announcement not found")

    content = str(data.get("content", "")).strip()

    if not content:
        raise HTTPException(400, "Comment cannot be empty")

    comment = models.Comment(
        announcement_id=announcement_id,
        student_id=student.id,
        content=content
    )

    db.add(comment)
    db.commit()
    db.refresh(comment)

    return {
        "message": "Comment added",
        "comment_id": comment.id
    }


# 4. VIEW COMMENTS

@router.get("/{announcement_id}/comments")
def get_comments(
    announcement_id: int,
    student=Depends(get_current_student),
    db: Session = Depends(get_db)
):
    comments = (
        db.query(models.Comment)
        .filter_by(announcement_id=announcement_id)
        .order_by(models.Comment.created_at.asc())
        .all()
    )

    result = []

    for c in comments:
        author = db.get(models.Student, c.student_id)

        likes = (
            db.query(models.CommentLike)
            .filter_by(comment_id=c.id)
            .count()
        )

        result.append({
            "id": c.id,
            "student_id": c.student_id,
            "student_name": author.name if author else "Student",
            "content": c.content,
            "likes": likes,
            "created_at": c.created_at.isoformat()
        })

    return result


# 5. LIKE OR UNLIKE A COMMENT

@router.post("/comments/{comment_id}/like")
def toggle_like(
    comment_id: int,
    student=Depends(get_current_student),
    db: Session = Depends(get_db)
):
    comment = db.get(models.Comment, comment_id)

    if not comment:
        raise HTTPException(404, "Comment not found")

    existing = (
        db.query(models.CommentLike)
        .filter_by(
            comment_id=comment_id,
            student_id=student.id
        )
        .first()
    )

    if existing:
        db.delete(existing)
        message = "Like removed"
    else:
        db.add(models.CommentLike(
            comment_id=comment_id,
            student_id=student.id
        ))
        message = "Comment liked"

    db.commit()

    count = (
        db.query(models.CommentLike)
        .filter_by(comment_id=comment_id)
        .count()
    )

    return {
        "message": message,
        "likes": count
    }


# 6. REPLY TO A COMMENT

@router.post("/comments/{comment_id}/replies")
def add_reply(
    comment_id: int,
    data: dict,
    student=Depends(get_current_student),
    db: Session = Depends(get_db)
):
    comment = db.get(models.Comment, comment_id)

    if not comment:
        raise HTTPException(404, "Comment not found")

    content = str(data.get("content", "")).strip()

    if not content:
        raise HTTPException(400, "Reply cannot be empty")

    reply = models.CommentReply(
        comment_id=comment_id,
        student_id=student.id,
        content=content
    )

    db.add(reply)
    db.commit()
    db.refresh(reply)

    return {
        "message": "Reply added",
        "reply_id": reply.id
    }


# 7. VIEW REPLIES

@router.get("/comments/{comment_id}/replies")
def get_replies(
    comment_id: int,
    student=Depends(get_current_student),
    db: Session = Depends(get_db)
):
    comment = db.get(models.Comment, comment_id)

    if not comment:
        raise HTTPException(404, "Comment not found")

    replies = (
        db.query(models.CommentReply)
        .filter_by(comment_id=comment_id)
        .order_by(models.CommentReply.created_at.asc())
        .all()
    )

    return [
        {
            "id": r.id,
            "student_name": (
                db.get(models.Student, r.student_id).name
                if db.get(models.Student, r.student_id)
                else "Student"
            ),
            "content": r.content,
            "created_at": r.created_at.isoformat()
        }
        for r in replies
    ]