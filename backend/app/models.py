from sqlalchemy import (
    Column, Integer, String, Float, Boolean,
    ForeignKey, DateTime, Text, UniqueConstraint
)
from datetime import datetime
from .database import Base


class College(Base):
    __tablename__ = "colleges"

    id = Column(Integer, primary_key=True)
    name = Column(String, nullable=False)


class Student(Base):
    __tablename__ = "students"

    id = Column(Integer, primary_key=True)
    college_id = Column(Integer, ForeignKey("colleges.id"))
    name = Column(String, nullable=False)
    email = Column(String, unique=True, nullable=False)
    password_hash = Column(String, nullable=False)
    percentage = Column(Float, default=0)
    backlogs = Column(Integer, default=0)
    linkedin_url = Column(String)
    instagram_url = Column(String)
    show_linkedin = Column(Boolean, default=True)
    show_instagram = Column(Boolean, default=False)
    role = Column(String, default="student")


class Job(Base):
    __tablename__ = "jobs"

    id = Column(Integer, primary_key=True)
    title = Column(String, nullable=False)
    company = Column(String, nullable=False)
    location = Column(String)
    pay = Column(String)
    min_percentage = Column(Float, default=0)
    max_backlogs = Column(Integer, default=0)
    deadline = Column(DateTime)
    is_open = Column(Boolean, default=True)


class Application(Base):
    __tablename__ = "applications"

    id = Column(Integer, primary_key=True)
    student_id = Column(Integer, ForeignKey("students.id"))
    job_id = Column(Integer, ForeignKey("jobs.id"))
    stage = Column(String, default="Applied")
    applied_at = Column(DateTime, default=datetime.utcnow)


# 1. ANNOUNCEMENTS

class Announcement(Base):
    __tablename__ = "announcements"

    id = Column(Integer, primary_key=True)
    title = Column(String, nullable=False)
    content = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    author_id = Column(Integer, ForeignKey("students.id"))


# 2. COMMENTS

class Comment(Base):
    __tablename__ = "comments"

    id = Column(Integer, primary_key=True)
    announcement_id = Column(Integer, ForeignKey("announcements.id"))
    student_id = Column(Integer, ForeignKey("students.id"))
    content = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)


# 3. COMMENT LIKES

class CommentLike(Base):
    __tablename__ = "comment_likes"

    id = Column(Integer, primary_key=True)
    comment_id = Column(Integer, ForeignKey("comments.id"))
    student_id = Column(Integer, ForeignKey("students.id"))

    __table_args__ = (
        UniqueConstraint("comment_id", "student_id"),
    )


# 4. COMMENT REPLIES

class CommentReply(Base):
    __tablename__ = "comment_replies"

    id = Column(Integer, primary_key=True)
    comment_id = Column(Integer, ForeignKey("comments.id"))
    student_id = Column(Integer, ForeignKey("students.id"))
    content = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)


# 5. INTERVIEWS

class Interview(Base):
    __tablename__ = "interviews"

    id = Column(Integer, primary_key=True)
    title = Column(String, nullable=False)
    company = Column(String, nullable=False)
    interview_date = Column(DateTime, nullable=False)
    venue = Column(String, default="")
    meeting_link = Column(String, default="")
    student_id = Column(Integer, ForeignKey("students.id"), nullable=True)
    job_id = Column(Integer, ForeignKey("jobs.id"), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)


# 6. ASSESSMENTS

class Assessment(Base):
    __tablename__ = "assessments"

    id = Column(Integer, primary_key=True)
    title = Column(String, nullable=False)
    description = Column(Text, default="")
    assessment_type = Column(String, default="Online Test")
    assessment_date = Column(DateTime, nullable=False)
    duration_minutes = Column(Integer, default=60)
    link = Column(String, default="")
    created_at = Column(DateTime, default=datetime.utcnow)
    # 7. ASSESSMENT QUESTIONS

class AssessmentQuestion(Base):
    __tablename__ = "assessment_questions"

    id = Column(Integer, primary_key=True)
    assessment_id = Column(
        Integer,
        ForeignKey("assessments.id"),
        nullable=False
    )
    question = Column(Text, nullable=False)
    option_a = Column(String, nullable=False)
    option_b = Column(String, nullable=False)
    option_c = Column(String, nullable=False)
    option_d = Column(String, nullable=False)
    correct_option = Column(String, nullable=False)
    marks = Column(Integer, default=1)


# 8. STUDENT ASSESSMENT ATTEMPTS

class AssessmentAttempt(Base):
    __tablename__ = "assessment_attempts"

    id = Column(Integer, primary_key=True)
    assessment_id = Column(
        Integer,
        ForeignKey("assessments.id"),
        nullable=False
    )
    student_id = Column(
        Integer,
        ForeignKey("students.id"),
        nullable=False
    )
    score = Column(Integer, default=0)
    total_marks = Column(Integer, default=0)
    status = Column(String, default="Submitted")
    started_at = Column(DateTime, default=datetime.utcnow)
    submitted_at = Column(DateTime, nullable=True)


# 9. STUDENT ASSESSMENT ANSWERS

class AssessmentAnswer(Base):
    __tablename__ = "assessment_answers"

    id = Column(Integer, primary_key=True)
    attempt_id = Column(
        Integer,
        ForeignKey("assessment_attempts.id"),
        nullable=False
    )
    question_id = Column(
        Integer,
        ForeignKey("assessment_questions.id"),
        nullable=False
    )
    selected_option = Column(String, nullable=False)
    is_correct = Column(Boolean, default=False)
    marks_awarded = Column(Integer, default=0)