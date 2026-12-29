import sys
from app.database import SessionLocal
from app import models

db = SessionLocal()
student = db.query(models.Student).filter_by(email=sys.argv[1]).first()
if not student:
    print("No student with that email")
else:
    student.role = "admin"
    db.commit()
    print("Done:", student.email, "is now admin")