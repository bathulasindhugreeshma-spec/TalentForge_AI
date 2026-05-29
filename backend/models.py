from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime

class User(BaseModel):
    user_id: str
    email: str
    name: str
    picture: Optional[str] = None
    created_at: datetime

class UserSession(BaseModel):
    user_id: str
    session_token: str
    expires_at: datetime
    created_at: datetime

class JobDescription(BaseModel):
    job_id: str
    user_id: str
    title: str
    experience_required: str
    required_skills: List[str]
    preferred_skills: List[str]
    responsibilities: List[str]
    qualifications: List[str]
    location: str
    employment_type: str
    created_at: datetime
    updated_at: datetime

class JobDescriptionCreate(BaseModel):
    title: str
    experience_required: str
    required_skills: List[str]
    preferred_skills: List[str] = []
    responsibilities: List[str]
    qualifications: List[str]
    location: str
    employment_type: str

class Candidate(BaseModel):
    candidate_id: str
    user_id: str
    name: str
    email: str
    phone: Optional[str] = None
    experience: Optional[str] = None
    skills: List[str] = []
    education: Optional[str] = None
    certifications: List[str] = []
    projects: List[str] = []
    current_company: Optional[str] = None
    current_designation: Optional[str] = None
    status: str = "Applied"
    created_at: datetime
    updated_at: datetime

class Resume(BaseModel):
    resume_id: str
    candidate_id: str
    user_id: str
    file_name: str
    file_path: str
    parsed_data: Dict[str, Any]
    created_at: datetime

class ResumeScore(BaseModel):
    score_id: str
    candidate_id: str
    job_id: str
    user_id: str
    overall_score: float
    skills_score: float
    experience_score: float
    education_score: float
    certification_score: float
    strengths: List[str]
    weaknesses: List[str]
    missing_skills: List[str]
    candidate_summary: str
    created_at: datetime

class InterviewQuestion(BaseModel):
    question: str
    expected_answer: str
    difficulty: str
    category: str
    evaluation_criteria: str

class InterviewQuestions(BaseModel):
    questions_id: str
    candidate_id: str
    job_id: str
    user_id: str
    basic_questions: List[InterviewQuestion]
    medium_questions: List[InterviewQuestion]
    advanced_questions: List[InterviewQuestion]
    created_at: datetime

class Interview(BaseModel):
    interview_id: str
    candidate_id: str
    job_id: str
    user_id: str
    interview_date: str
    interview_time: str
    meeting_link: str
    status: str = "Scheduled"
    created_at: datetime
    updated_at: datetime

class Communication(BaseModel):
    comm_id: str
    candidate_id: str
    user_id: str
    type: str
    content: Dict[str, Any]
    status: str
    created_at: datetime

class SalaryRecommendation(BaseModel):
    salary_id: str
    candidate_id: str
    job_id: str
    user_id: str
    market_salary_range: Dict[str, float]
    recommended_salary_range: Dict[str, float]
    suggested_offer: float
    confidence_level: str
    reasoning: str
    created_at: datetime

class InterviewFeedback(BaseModel):
    feedback_id: str
    interview_id: str
    user_id: str
    technical_rating: int
    communication_rating: int
    problem_solving_rating: int
    overall_recommendation: str
    notes: Optional[str] = None
    created_at: datetime