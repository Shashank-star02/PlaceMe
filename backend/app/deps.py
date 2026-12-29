from fastapi import Depends, HTTPException
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from jose import jwt, JWTError
from sqlalchemy.orm import Session
from .database import get_db
from . import models
from .security import SECRET_KEY, ALGORITHM

bearer = HTTPBearer()

def get_current_student(
    creds: HTTPAuthorizationCredentials = Depends(bearer),
    db: Session = Depends(get_db),
):
    try:
        payload = jwt.decode(creds.credentials, SECRET_KEY, algorithms=[ALGORITHM])
        student_id = int(payload["sub"])
    except (JWTError, KeyError, ValueError):
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    student = db.get(models.Student, student_id)
    if not student:
        raise HTTPException(status_code=401, detail="Student not found")
    return student
def require_admin(student=Depends(get_current_student)):
    if student.role not in ("admin", "recruiter"):
        raise HTTPException(status_code=403, detail="Admins and recruiters only")
    return student