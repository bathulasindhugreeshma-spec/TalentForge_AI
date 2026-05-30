from fastapi import FastAPI, APIRouter, HTTPException, UploadFile, File, Cookie, Header, Response
from fastapi.responses import FileResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import requests
import shutil

from models import *
from auth import get_current_user
from ai_services import ResumeScoringService, InterviewQuestionService, SalaryRecommendationService
from resume_parser import ResumeParser
from invitation_generator import InvitationGenerator

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")

UPLOAD_DIR = ROOT_DIR / "uploads"
UPLOAD_DIR.mkdir(exist_ok=True)

resume_parser = ResumeParser()
resume_scoring_service = ResumeScoringService()
interview_question_service = InterviewQuestionService()
salary_recommendation_service = SalaryRecommendationService()


@api_router.get("/")
async def root():
    return {"message": "TalentForge AI API"}


@api_router.post("/auth/session")
async def create_session(response: Response, session_id: str = Header(..., alias="X-Session-ID")):
    """Exchange session_id for user data and create session"""
    try:
        auth_response = requests.get(
            "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
            headers={"X-Session-ID": session_id}
        )
        
        if auth_response.status_code != 200:
            raise HTTPException(status_code=401, detail="Invalid session_id")
        
        user_data = auth_response.json()
        
        user_id = f"user_{uuid.uuid4().hex[:12]}"
        existing_user = await db.users.find_one({"email": user_data["email"]}, {"_id": 0})
        
        if existing_user:
            user_id = existing_user["user_id"]
            await db.users.update_one(
                {"user_id": user_id},
                {"$set": {
                    "name": user_data["name"],
                    "picture": user_data.get("picture")
                }}
            )
        else:
            await db.users.insert_one({
                "user_id": user_id,
                "email": user_data["email"],
                "name": user_data["name"],
                "picture": user_data.get("picture"),
                "created_at": datetime.now(timezone.utc)
            })
        
        session_token = user_data["session_token"]
        expires_at = datetime.now(timezone.utc) + timedelta(days=7)
        
        await db.user_sessions.insert_one({
            "user_id": user_id,
            "session_token": session_token,
            "expires_at": expires_at,
            "created_at": datetime.now(timezone.utc)
        })
        
        user = await db.users.find_one({"user_id": user_id}, {"_id": 0})
        
        # Set the session cookie
        response.set_cookie(
            key="session_token",
            value=session_token,
            max_age=7*24*60*60,  # 7 days
            httponly=True,
            secure=True,
            samesite="none",
            path="/"
        )
        
        return {
            "session_token": session_token,
            "user": user
        }
    
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@api_router.get("/auth/me")
async def get_me(session_token: Optional[str] = Cookie(None), authorization: Optional[str] = Header(None)):
    """Get current user info"""
    user = await get_current_user(db, session_token, authorization)
    return user


@api_router.post("/auth/logout")
async def logout(response: Response, session_token: Optional[str] = Cookie(None)):
    """Logout user"""
    if session_token:
        await db.user_sessions.delete_one({"session_token": session_token})
    
    response.delete_cookie("session_token", path="/", samesite="none", secure=True)
    return {"message": "Logged out successfully"}


@api_router.post("/jobs", response_model=JobDescription)
async def create_job(job: JobDescriptionCreate, session_token: Optional[str] = Cookie(None), authorization: Optional[str] = Header(None)):
    """Create new job description"""
    user = await get_current_user(db, session_token, authorization)
    
    job_id = f"job_{uuid.uuid4().hex[:12]}"
    now = datetime.now(timezone.utc)
    
    job_doc = {
        "job_id": job_id,
        "user_id": user["user_id"],
        **job.model_dump(),
        "created_at": now,
        "updated_at": now
    }
    
    await db.job_descriptions.insert_one(job_doc)
    
    result = await db.job_descriptions.find_one({"job_id": job_id}, {"_id": 0})
    return JobDescription(**result)


@api_router.get("/jobs", response_model=List[JobDescription])
async def get_jobs(session_token: Optional[str] = Cookie(None), authorization: Optional[str] = Header(None)):
    """Get all job descriptions for current user"""
    user = await get_current_user(db, session_token, authorization)
    
    jobs = await db.job_descriptions.find({"user_id": user["user_id"]}, {"_id": 0}).to_list(1000)
    return [JobDescription(**job) for job in jobs]


@api_router.get("/jobs/{job_id}", response_model=JobDescription)
async def get_job(job_id: str, session_token: Optional[str] = Cookie(None), authorization: Optional[str] = Header(None)):
    """Get specific job description"""
    user = await get_current_user(db, session_token, authorization)
    
    job = await db.job_descriptions.find_one({"job_id": job_id, "user_id": user["user_id"]}, {"_id": 0})
    
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    return JobDescription(**job)


@api_router.put("/jobs/{job_id}", response_model=JobDescription)
async def update_job(job_id: str, job_update: JobDescriptionCreate, session_token: Optional[str] = Cookie(None), authorization: Optional[str] = Header(None)):
    """Update job description"""
    user = await get_current_user(db, session_token, authorization)
    
    existing = await db.job_descriptions.find_one({"job_id": job_id, "user_id": user["user_id"]}, {"_id": 0})
    
    if not existing:
        raise HTTPException(status_code=404, detail="Job not found")
    
    update_data = job_update.model_dump()
    update_data["updated_at"] = datetime.now(timezone.utc)
    
    await db.job_descriptions.update_one(
        {"job_id": job_id, "user_id": user["user_id"]},
        {"$set": update_data}
    )
    
    result = await db.job_descriptions.find_one({"job_id": job_id}, {"_id": 0})
    return JobDescription(**result)


@api_router.delete("/jobs/{job_id}")
async def delete_job(job_id: str, session_token: Optional[str] = Cookie(None), authorization: Optional[str] = Header(None)):
    """Delete job description"""
    user = await get_current_user(db, session_token, authorization)
    
    result = await db.job_descriptions.delete_one({"job_id": job_id, "user_id": user["user_id"]})
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Job not found")
    
    return {"message": "Job deleted successfully"}


@api_router.post("/resumes/upload")
async def upload_resume(files: List[UploadFile] = File(...), session_token: Optional[str] = Cookie(None), authorization: Optional[str] = Header(None)):
    """Upload and parse resumes"""
    user = await get_current_user(db, session_token, authorization)
    
    results = []
    
    for file in files:
        file_ext = os.path.splitext(file.filename)[1].lower()
        
        if file_ext not in ['.pdf', '.doc', '.docx']:
            results.append({
                "filename": file.filename,
                "status": "error",
                "message": "Unsupported file format"
            })
            continue
        
        file_path = UPLOAD_DIR / f"{uuid.uuid4().hex}_{file.filename}"
        
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
        
        try:
            parsed_data = await resume_parser.parse_resume(str(file_path))
            
            if not parsed_data.get("email"):
                results.append({
                    "filename": file.filename,
                    "status": "error",
                    "message": "Could not extract email from resume"
                })
                continue
            
            candidate_id = f"candidate_{uuid.uuid4().hex[:12]}"
            
            existing_candidate = await db.candidates.find_one(
                {"email": parsed_data["email"], "user_id": user["user_id"]},
                {"_id": 0}
            )
            
            if existing_candidate:
                candidate_id = existing_candidate["candidate_id"]
            else:
                now = datetime.now(timezone.utc)
                candidate_doc = {
                    "candidate_id": candidate_id,
                    "user_id": user["user_id"],
                    "name": parsed_data.get("name", ""),
                    "email": parsed_data.get("email", ""),
                    "phone": parsed_data.get("phone", ""),
                    "experience": parsed_data.get("experience", ""),
                    "skills": parsed_data.get("skills", []),
                    "education": parsed_data.get("education", ""),
                    "certifications": parsed_data.get("certifications", []),
                    "projects": parsed_data.get("projects", []),
                    "current_company": parsed_data.get("current_company", ""),
                    "current_designation": parsed_data.get("current_designation", ""),
                    "status": "Applied",
                    "created_at": now,
                    "updated_at": now
                }
                
                await db.candidates.insert_one(candidate_doc)
            
            resume_id = f"resume_{uuid.uuid4().hex[:12]}"
            resume_doc = {
                "resume_id": resume_id,
                "candidate_id": candidate_id,
                "user_id": user["user_id"],
                "file_name": file.filename,
                "file_path": str(file_path),
                "parsed_data": parsed_data,
                "created_at": datetime.now(timezone.utc)
            }
            
            await db.resumes.insert_one(resume_doc)
            
            results.append({
                "filename": file.filename,
                "status": "success",
                "candidate_id": candidate_id,
                "resume_id": resume_id
            })
        
        except Exception as e:
            results.append({
                "filename": file.filename,
                "status": "error",
                "message": str(e)
            })
    
    return {"results": results}


@api_router.get("/candidates", response_model=List[Candidate])
async def get_candidates(status: Optional[str] = None, session_token: Optional[str] = Cookie(None), authorization: Optional[str] = Header(None)):
    """Get all candidates"""
    user = await get_current_user(db, session_token, authorization)
    
    query = {"user_id": user["user_id"]}
    if status:
        query["status"] = status
    
    candidates = await db.candidates.find(query, {"_id": 0}).to_list(1000)
    
    # Fetch scores for all candidates
    result = []
    for candidate in candidates:
        scores = await db.resume_scores.find(
            {"candidate_id": candidate["candidate_id"]},
            {"_id": 0, "overall_score": 1}
        ).to_list(10)
        if scores:
            candidate["top_score"] = max(score.get("overall_score", 0) for score in scores)
        result.append(candidate)
    
    return result


@api_router.get("/candidates/{candidate_id}", response_model=Candidate)
async def get_candidate(candidate_id: str, session_token: Optional[str] = Cookie(None), authorization: Optional[str] = Header(None)):
    """Get specific candidate"""
    user = await get_current_user(db, session_token, authorization)
    
    candidate = await db.candidates.find_one({"candidate_id": candidate_id, "user_id": user["user_id"]}, {"_id": 0})
    
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")
    
    return Candidate(**candidate)


@api_router.put("/candidates/{candidate_id}/status")
async def update_candidate_status(candidate_id: str, status: str, session_token: Optional[str] = Cookie(None), authorization: Optional[str] = Header(None)):
    """Update candidate status"""
    user = await get_current_user(db, session_token, authorization)
    
    await db.candidates.update_one(
        {"candidate_id": candidate_id, "user_id": user["user_id"]},
        {"$set": {"status": status, "updated_at": datetime.now(timezone.utc)}}
    )
    
    return {"message": "Status updated successfully"}


@api_router.delete("/candidates/{candidate_id}")
async def delete_candidate(candidate_id: str, session_token: Optional[str] = Cookie(None), authorization: Optional[str] = Header(None)):
    """Delete a candidate and all associated data (resumes, scores, questions, salaries, interviews, communications)"""
    user = await get_current_user(db, session_token, authorization)
    
    candidate = await db.candidates.find_one(
        {"candidate_id": candidate_id, "user_id": user["user_id"]},
        {"_id": 0}
    )
    
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")
    
    # Remove uploaded resume files from disk
    resumes = await db.resumes.find(
        {"candidate_id": candidate_id, "user_id": user["user_id"]},
        {"_id": 0, "file_path": 1}
    ).to_list(1000)
    
    for resume in resumes:
        file_path = resume.get("file_path")
        if file_path and os.path.exists(file_path):
            try:
                os.remove(file_path)
            except OSError as e:
                logger.warning(f"Could not delete file {file_path}: {e}")
    
    # Delete from all related collections scoped to this user
    scope = {"candidate_id": candidate_id, "user_id": user["user_id"]}
    await db.resumes.delete_many(scope)
    await db.resume_scores.delete_many(scope)
    await db.interview_questions.delete_many(scope)
    await db.salary_recommendations.delete_many(scope)
    await db.interviews.delete_many(scope)
    await db.communications.delete_many(scope)
    await db.candidates.delete_one({"candidate_id": candidate_id, "user_id": user["user_id"]})
    
    return {"message": "Candidate and all associated data deleted successfully"}


@api_router.post("/ai/analyze-candidate")
async def analyze_candidate_complete(candidate_id: str, job_id: str, session_token: Optional[str] = Cookie(None), authorization: Optional[str] = Header(None)):
    """Generate all AI insights for a candidate against a job"""
    user = await get_current_user(db, session_token, authorization)
    
    candidate = await db.candidates.find_one({"candidate_id": candidate_id, "user_id": user["user_id"]}, {"_id": 0})
    job = await db.job_descriptions.find_one({"job_id": job_id, "user_id": user["user_id"]}, {"_id": 0})
    
    if not candidate or not job:
        raise HTTPException(status_code=404, detail="Candidate or Job not found")
    
    results = {}
    
    # Generate score
    try:
        existing_score = await db.resume_scores.find_one(
            {"candidate_id": candidate_id, "job_id": job_id},
            {"_id": 0}
        )
        
        if existing_score:
            results["score"] = existing_score
        else:
            score_data = await resume_scoring_service.score_resume(job, candidate)
            score_id = f"score_{uuid.uuid4().hex[:12]}"
            score_doc = {
                "score_id": score_id,
                "candidate_id": candidate_id,
                "job_id": job_id,
                "user_id": user["user_id"],
                **score_data,
                "created_at": datetime.now(timezone.utc)
            }
            await db.resume_scores.insert_one(score_doc.copy())
            await db.candidates.update_one(
                {"candidate_id": candidate_id},
                {"$set": {"status": "AI Reviewed"}}
            )
            # Remove _id if MongoDB added it
            score_doc.pop("_id", None)
            results["score"] = score_doc
    except Exception as e:
        results["score_error"] = str(e)
    
    # Generate interview questions
    try:
        existing_questions = await db.interview_questions.find_one(
            {"candidate_id": candidate_id, "job_id": job_id},
            {"_id": 0}
        )
        
        if existing_questions:
            results["questions"] = existing_questions
        else:
            questions_data = await interview_question_service.generate_questions(job, candidate)
            questions_id = f"questions_{uuid.uuid4().hex[:12]}"
            questions_doc = {
                "questions_id": questions_id,
                "candidate_id": candidate_id,
                "job_id": job_id,
                "user_id": user["user_id"],
                "basic_questions": questions_data["basic_questions"],
                "medium_questions": questions_data["medium_questions"],
                "advanced_questions": questions_data["advanced_questions"],
                "created_at": datetime.now(timezone.utc)
            }
            await db.interview_questions.insert_one(questions_doc.copy())
            # Remove _id if MongoDB added it
            questions_doc.pop("_id", None)
            results["questions"] = questions_doc
    except Exception as e:
        results["questions_error"] = str(e)
    
    # Generate salary recommendation
    try:
        existing_salary = await db.salary_recommendations.find_one(
            {"candidate_id": candidate_id, "job_id": job_id},
            {"_id": 0}
        )
        
        if existing_salary:
            results["salary"] = existing_salary
        else:
            salary_data = await salary_recommendation_service.recommend_salary(job, candidate)
            salary_id = f"salary_{uuid.uuid4().hex[:12]}"
            salary_doc = {
                "salary_id": salary_id,
                "candidate_id": candidate_id,
                "job_id": job_id,
                "user_id": user["user_id"],
                **salary_data,
                "created_at": datetime.now(timezone.utc)
            }
            await db.salary_recommendations.insert_one(salary_doc.copy())
            # Remove _id if MongoDB added it
            salary_doc.pop("_id", None)
            results["salary"] = salary_doc
    except Exception as e:
        results["salary_error"] = str(e)
    
    return results


@api_router.post("/ai/score-resume")
async def score_resume(candidate_id: str, job_id: str, session_token: Optional[str] = Cookie(None), authorization: Optional[str] = Header(None)):
    """Score candidate resume against job description"""
    user = await get_current_user(db, session_token, authorization)
    
    candidate = await db.candidates.find_one({"candidate_id": candidate_id, "user_id": user["user_id"]}, {"_id": 0})
    job = await db.job_descriptions.find_one({"job_id": job_id, "user_id": user["user_id"]}, {"_id": 0})
    
    if not candidate or not job:
        raise HTTPException(status_code=404, detail="Candidate or Job not found")
    
    existing_score = await db.resume_scores.find_one(
        {"candidate_id": candidate_id, "job_id": job_id},
        {"_id": 0}
    )
    
    if existing_score:
        return ResumeScore(**existing_score)
    
    score_data = await resume_scoring_service.score_resume(job, candidate)
    
    score_id = f"score_{uuid.uuid4().hex[:12]}"
    score_doc = {
        "score_id": score_id,
        "candidate_id": candidate_id,
        "job_id": job_id,
        "user_id": user["user_id"],
        **score_data,
        "created_at": datetime.now(timezone.utc)
    }
    
    await db.resume_scores.insert_one(score_doc)
    
    await db.candidates.update_one(
        {"candidate_id": candidate_id},
        {"$set": {"status": "AI Reviewed"}}
    )
    
    result = await db.resume_scores.find_one({"score_id": score_id}, {"_id": 0})
    return ResumeScore(**result)


@api_router.get("/ai/resume-score/{candidate_id}/{job_id}")
async def get_resume_score(candidate_id: str, job_id: str, session_token: Optional[str] = Cookie(None), authorization: Optional[str] = Header(None)):
    """Get existing resume score"""
    user = await get_current_user(db, session_token, authorization)
    
    score = await db.resume_scores.find_one(
        {"candidate_id": candidate_id, "job_id": job_id, "user_id": user["user_id"]},
        {"_id": 0}
    )
    
    if not score:
        raise HTTPException(status_code=404, detail="Score not found")
    
    return ResumeScore(**score)


@api_router.post("/ai/interview-questions")
async def generate_interview_questions(candidate_id: str, job_id: str, session_token: Optional[str] = Cookie(None), authorization: Optional[str] = Header(None)):
    """Generate AI interview questions"""
    user = await get_current_user(db, session_token, authorization)
    
    candidate = await db.candidates.find_one({"candidate_id": candidate_id, "user_id": user["user_id"]}, {"_id": 0})
    job = await db.job_descriptions.find_one({"job_id": job_id, "user_id": user["user_id"]}, {"_id": 0})
    
    if not candidate or not job:
        raise HTTPException(status_code=404, detail="Candidate or Job not found")
    
    existing_questions = await db.interview_questions.find_one(
        {"candidate_id": candidate_id, "job_id": job_id},
        {"_id": 0}
    )
    
    if existing_questions:
        return InterviewQuestions(**existing_questions)
    
    questions_data = await interview_question_service.generate_questions(job, candidate)
    
    questions_id = f"questions_{uuid.uuid4().hex[:12]}"
    questions_doc = {
        "questions_id": questions_id,
        "candidate_id": candidate_id,
        "job_id": job_id,
        "user_id": user["user_id"],
        "basic_questions": questions_data["basic_questions"],
        "medium_questions": questions_data["medium_questions"],
        "advanced_questions": questions_data["advanced_questions"],
        "created_at": datetime.now(timezone.utc)
    }
    
    await db.interview_questions.insert_one(questions_doc)
    
    result = await db.interview_questions.find_one({"questions_id": questions_id}, {"_id": 0})
    return InterviewQuestions(**result)


@api_router.get("/ai/interview-questions/{candidate_id}/{job_id}")
async def get_interview_questions(candidate_id: str, job_id: str, session_token: Optional[str] = Cookie(None), authorization: Optional[str] = Header(None)):
    """Get existing interview questions"""
    user = await get_current_user(db, session_token, authorization)
    
    questions = await db.interview_questions.find_one(
        {"candidate_id": candidate_id, "job_id": job_id, "user_id": user["user_id"]},
        {"_id": 0}
    )
    
    if not questions:
        raise HTTPException(status_code=404, detail="Questions not found")
    
    return InterviewQuestions(**questions)


@api_router.post("/ai/salary-recommendation")
async def generate_salary_recommendation(candidate_id: str, job_id: str, session_token: Optional[str] = Cookie(None), authorization: Optional[str] = Header(None)):
    """Generate AI salary recommendation"""
    user = await get_current_user(db, session_token, authorization)
    
    candidate = await db.candidates.find_one({"candidate_id": candidate_id, "user_id": user["user_id"]}, {"_id": 0})
    job = await db.job_descriptions.find_one({"job_id": job_id, "user_id": user["user_id"]}, {"_id": 0})
    
    if not candidate or not job:
        raise HTTPException(status_code=404, detail="Candidate or Job not found")
    
    existing_salary = await db.salary_recommendations.find_one(
        {"candidate_id": candidate_id, "job_id": job_id},
        {"_id": 0}
    )
    
    if existing_salary:
        return SalaryRecommendation(**existing_salary)
    
    salary_data = await salary_recommendation_service.recommend_salary(job, candidate)
    
    salary_id = f"salary_{uuid.uuid4().hex[:12]}"
    salary_doc = {
        "salary_id": salary_id,
        "candidate_id": candidate_id,
        "job_id": job_id,
        "user_id": user["user_id"],
        **salary_data,
        "created_at": datetime.now(timezone.utc)
    }
    
    await db.salary_recommendations.insert_one(salary_doc)
    
    result = await db.salary_recommendations.find_one({"salary_id": salary_id}, {"_id": 0})
    return SalaryRecommendation(**result)


@api_router.get("/ai/salary-recommendation/{candidate_id}/{job_id}")
async def get_salary_recommendation(candidate_id: str, job_id: str, session_token: Optional[str] = Cookie(None), authorization: Optional[str] = Header(None)):
    """Get existing salary recommendation"""
    user = await get_current_user(db, session_token, authorization)
    
    salary = await db.salary_recommendations.find_one(
        {"candidate_id": candidate_id, "job_id": job_id, "user_id": user["user_id"]},
        {"_id": 0}
    )
    
    if not salary:
        raise HTTPException(status_code=404, detail="Salary recommendation not found")
    
    return SalaryRecommendation(**salary)


@api_router.post("/interviews/generate-invitation")
async def generate_invitation(candidate_id: str, job_id: str, session_token: Optional[str] = Cookie(None), authorization: Optional[str] = Header(None)):
    """Generate interview invitation"""
    user = await get_current_user(db, session_token, authorization)
    
    candidate = await db.candidates.find_one({"candidate_id": candidate_id, "user_id": user["user_id"]}, {"_id": 0})
    job = await db.job_descriptions.find_one({"job_id": job_id, "user_id": user["user_id"]}, {"_id": 0})
    
    if not candidate or not job:
        raise HTTPException(status_code=404, detail="Candidate or Job not found")
    
    interview_date = (datetime.now(timezone.utc) + timedelta(days=7)).strftime("%Y-%m-%d")
    interview_time = "10:00 AM"
    meeting_link = f"https://meet.talentforge.ai/{uuid.uuid4().hex[:8]}"
    
    existing_conflicts = await db.interviews.find({
        "user_id": user["user_id"],
        "interview_date": interview_date,
        "interview_time": interview_time
    }, {"_id": 0}).to_list(100)
    
    if existing_conflicts:
        interview_time = "02:00 PM"
    
    invitation_content = InvitationGenerator.generate_invitation_content(
        candidate["name"],
        job["title"],
        interview_date,
        interview_time,
        meeting_link
    )
    
    interview_id = f"interview_{uuid.uuid4().hex[:12]}"
    interview_doc = {
        "interview_id": interview_id,
        "candidate_id": candidate_id,
        "job_id": job_id,
        "user_id": user["user_id"],
        "interview_date": interview_date,
        "interview_time": interview_time,
        "meeting_link": meeting_link,
        "status": "Invitation Generated",
        "created_at": datetime.now(timezone.utc),
        "updated_at": datetime.now(timezone.utc)
    }
    
    await db.interviews.insert_one(interview_doc)
    
    comm_id = f"comm_{uuid.uuid4().hex[:12]}"
    comm_doc = {
        "comm_id": comm_id,
        "candidate_id": candidate_id,
        "user_id": user["user_id"],
        "type": "Invitation Generated",
        "content": invitation_content,
        "status": "Draft",
        "created_at": datetime.now(timezone.utc)
    }
    
    await db.communications.insert_one(comm_doc)
    
    return {
        "interview_id": interview_id,
        "invitation_content": invitation_content,
        "communication_id": comm_id
    }


@api_router.post("/interviews/{interview_id}/mark-sent")
async def mark_invitation_sent(interview_id: str, session_token: Optional[str] = Cookie(None), authorization: Optional[str] = Header(None)):
    """Mark invitation as sent"""
    user = await get_current_user(db, session_token, authorization)
    
    interview = await db.interviews.find_one({"interview_id": interview_id, "user_id": user["user_id"]}, {"_id": 0})
    
    if not interview:
        raise HTTPException(status_code=404, detail="Interview not found")
    
    await db.interviews.update_one(
        {"interview_id": interview_id},
        {"$set": {"status": "Scheduled", "updated_at": datetime.now(timezone.utc)}}
    )
    
    await db.candidates.update_one(
        {"candidate_id": interview["candidate_id"]},
        {"$set": {"status": "Interview Scheduled"}}
    )
    
    await db.communications.update_one(
        {"candidate_id": interview["candidate_id"], "type": "Invitation Generated"},
        {"$set": {"status": "Sent", "type": "Marked As Sent"}}
    )
    
    return {"message": "Invitation marked as sent"}


@api_router.get("/interviews")
async def get_interviews(session_token: Optional[str] = Cookie(None), authorization: Optional[str] = Header(None)):
    """Get all interviews"""
    user = await get_current_user(db, session_token, authorization)
    
    interviews = await db.interviews.find({"user_id": user["user_id"]}, {"_id": 0}).to_list(1000)
    return interviews


@api_router.get("/communications/{candidate_id}")
async def get_communications(candidate_id: str, session_token: Optional[str] = Cookie(None), authorization: Optional[str] = Header(None)):
    """Get communication history for candidate"""
    user = await get_current_user(db, session_token, authorization)
    
    comms = await db.communications.find(
        {"candidate_id": candidate_id, "user_id": user["user_id"]},
        {"_id": 0}
    ).sort("created_at", -1).to_list(1000)
    
    return comms


@api_router.get("/analytics/dashboard")
async def get_dashboard_analytics(session_token: Optional[str] = Cookie(None), authorization: Optional[str] = Header(None)):
    """Get dashboard analytics"""
    user = await get_current_user(db, session_token, authorization)
    
    total_jobs = await db.job_descriptions.count_documents({"user_id": user["user_id"]})
    total_candidates = await db.candidates.count_documents({"user_id": user["user_id"]})
    total_resumes = await db.resumes.count_documents({"user_id": user["user_id"]})
    
    # Count selected candidates (no longer "Shortlisted")
    total_shortlisted = await db.candidates.count_documents({
        "user_id": user["user_id"], 
        "status": "Selected"
    })
    
    # Count only interviews that were actually sent (status "Scheduled")
    total_interviews = await db.interviews.count_documents({
        "user_id": user["user_id"],
        "status": "Scheduled"
    })
    
    invitations_generated = await db.communications.count_documents({"user_id": user["user_id"], "type": "Invitation Generated"})
    invitations_sent = await db.communications.count_documents({"user_id": user["user_id"], "type": "Marked As Sent"})
    
    candidates_by_status = {}
    for status in ["Applied", "AI Reviewed", "Interview Scheduled", "Interview Completed", "Selected", "Rejected"]:
        count = await db.candidates.count_documents({"user_id": user["user_id"], "status": status})
        if count > 0:  # Only include statuses with candidates
            candidates_by_status[status] = count
    
    all_scores = await db.resume_scores.find({"user_id": user["user_id"]}, {"_id": 0, "overall_score": 1, "candidate_id": 1}).to_list(1000)
    
    score_distribution = {"Excellent": 0, "Strong": 0, "Moderate": 0, "Weak": 0}
    for score in all_scores:
        overall = score.get("overall_score", 0)
        if overall >= 9:
            score_distribution["Excellent"] += 1
        elif overall >= 8:
            score_distribution["Strong"] += 1
        elif overall >= 6:
            score_distribution["Moderate"] += 1
        else:
            score_distribution["Weak"] += 1
    
    top_candidates = await db.resume_scores.find(
        {"user_id": user["user_id"]},
        {"_id": 0}
    ).sort("overall_score", -1).limit(5).to_list(5)
    
    for tc in top_candidates:
        candidate = await db.candidates.find_one({"candidate_id": tc["candidate_id"]}, {"_id": 0})
        tc["candidate_name"] = candidate["name"] if candidate else "Unknown"
    
    return {
        "total_jobs": total_jobs,
        "total_candidates": total_candidates,
        "total_resumes": total_resumes,
        "total_shortlisted": total_shortlisted,
        "total_interviews": total_interviews,
        "invitations_generated": invitations_generated,
        "invitations_sent": invitations_sent,
        "candidates_by_status": candidates_by_status,
        "score_distribution": score_distribution,
        "top_candidates": top_candidates
    }


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
