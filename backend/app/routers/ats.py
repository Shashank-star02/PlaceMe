import re
from fastapi import APIRouter, Depends
from pydantic import BaseModel
from ..deps import get_current_student

router = APIRouter(prefix="/ats", tags=["ATS"])

STOP = {
    "the", "and", "for", "with", "you", "are", "our", "will", "have", "has",
    "from", "that", "this", "your", "who", "all", "any", "can", "per", "etc",
    "work", "working", "years", "year", "must", "should", "role", "job",
"required", "requirements", "responsibilities", "ability", "good",
    "looking", "seeking", "need", "needed", "also", "knowledge", "strong",
    "experience", "team", "join", "candidate", "candidates", "plus",
}

class AtsIn(BaseModel):
    resume: str
    job_description: str

def words(text: str):
    found = re.findall(r"[a-zA-Z][a-zA-Z+#]{2,}", text.lower())
    return {w for w in found if w not in STOP}

@router.post("/check")
def check(data: AtsIn, student=Depends(get_current_student)):
    job = words(data.job_description)
    resume = words(data.resume)
    if not job:
        return {"score": 0, "found": [], "missing": []}
    found = sorted(job & resume)
    missing = sorted(job - resume)
    score = round(len(found) / len(job) * 100)
    return {"score": score, "found": found[:25], "missing": missing[:25]}