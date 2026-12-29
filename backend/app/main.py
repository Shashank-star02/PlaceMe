from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .database import engine, Base
from . import models
from .routers import auth, jobs, applications, ats, students, announcements, interviews, assessments

Base.metadata.create_all(bind=engine)

app = FastAPI(title="PlaceMe API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(jobs.router)
app.include_router(applications.router)
app.include_router(ats.router)
app.include_router(students.router)

app.include_router(announcements.router)
app.include_router(interviews.router)
app.include_router(assessments.router)

@app.get("/")
def home():
    return {"message": "PlaceMe API is running"}
