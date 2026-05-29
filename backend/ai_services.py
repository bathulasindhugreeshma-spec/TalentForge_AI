import os
from typing import List, Dict, Any
from emergentintegrations.llm.chat import LlmChat, UserMessage
from dotenv import load_dotenv

load_dotenv()

class AIService:
    def __init__(self):
        self.api_key = os.getenv("EMERGENT_LLM_KEY")
        
    async def generate_response(self, system_message: str, user_message: str, session_id: str = "default") -> str:
        chat = LlmChat(
            api_key=self.api_key,
            session_id=session_id,
            system_message=system_message
        ).with_model("openai", "gpt-5.2")
        
        message = UserMessage(text=user_message)
        response = await chat.send_message(message)
        return response

class ResumeScoringService(AIService):
    async def score_resume(self, job_description: Dict[str, Any], candidate: Dict[str, Any]) -> Dict[str, Any]:
        system_message = "You are an expert HR AI assistant that evaluates candidate resumes against job descriptions. Provide detailed, objective scoring."
        
        user_message = f"""Evaluate this candidate against the job description.

Job Description:
- Title: {job_description.get('title')}
- Experience Required: {job_description.get('experience_required')}
- Required Skills: {', '.join(job_description.get('required_skills', []))}
- Preferred Skills: {', '.join(job_description.get('preferred_skills', []))}
- Qualifications: {', '.join(job_description.get('qualifications', []))}

Candidate Profile:
- Name: {candidate.get('name')}
- Experience: {candidate.get('experience')}
- Skills: {', '.join(candidate.get('skills', []))}
- Education: {candidate.get('education')}
- Certifications: {', '.join(candidate.get('certifications', []))}
- Current Company: {candidate.get('current_company')}
- Current Designation: {candidate.get('current_designation')}

Provide a JSON response with:
{{
  "overall_score": 0-10,
  "skills_score": 0-10,
  "experience_score": 0-10,
  "education_score": 0-10,
  "certification_score": 0-10,
  "strengths": ["strength1", "strength2", "strength3"],
  "weaknesses": ["weakness1", "weakness2"],
  "missing_skills": ["skill1", "skill2"],
  "candidate_summary": "Brief 2-3 sentence summary"
}}

Only return valid JSON, no markdown formatting."""
        
        response = await self.generate_response(system_message, user_message, f"resume_score_{candidate.get('candidate_id')}")
        
        import json
        response_clean = response.strip()
        if response_clean.startswith("```json"):
            response_clean = response_clean[7:]
        if response_clean.startswith("```"):
            response_clean = response_clean[3:]
        if response_clean.endswith("```"):
            response_clean = response_clean[:-3]
        
        return json.loads(response_clean.strip())

class InterviewQuestionService(AIService):
    async def generate_questions(self, job_description: Dict[str, Any], candidate: Dict[str, Any]) -> Dict[str, List[Dict[str, str]]]:
        system_message = "You are an expert HR interviewer that generates relevant, insightful interview questions based on job requirements and candidate profiles."
        
        user_message = f"""Generate interview questions for this candidate and role.

Job Description:
- Title: {job_description.get('title')}
- Required Skills: {', '.join(job_description.get('required_skills', []))}
- Responsibilities: {', '.join(job_description.get('responsibilities', []))}

Candidate:
- Skills: {', '.join(candidate.get('skills', []))}
- Experience: {candidate.get('experience')}

Generate exactly:
- 10 Basic questions (general questions about background, motivation, and understanding of role)
- 10 Medium questions (scenario-based, behavioral, and problem-solving questions)
- 10 Advanced questions (deep technical questions, system design, and coding challenges)

For each question provide:
- question: The interview question
- expected_answer: What a good answer should cover
- difficulty: basic/medium/advanced
- category: technical/behavioral/scenario_based/problem_solving/coding
- evaluation_criteria: How to evaluate the answer

IMPORTANT: Include at least 3-4 coding questions in the advanced section for technical roles.

Return as JSON:
{{
  "basic_questions": [{{"question": "...", "expected_answer": "...", "difficulty": "basic", "category": "...", "evaluation_criteria": "..."}}],
  "medium_questions": [...],
  "advanced_questions": [...]
}}

Only return valid JSON, no markdown."""
        
        response = await self.generate_response(system_message, user_message, f"questions_{candidate.get('candidate_id')}")
        
        import json
        response_clean = response.strip()
        if response_clean.startswith("```json"):
            response_clean = response_clean[7:]
        if response_clean.startswith("```"):
            response_clean = response_clean[3:]
        if response_clean.endswith("```"):
            response_clean = response_clean[:-3]
        
        return json.loads(response_clean.strip())

class SalaryRecommendationService(AIService):
    async def recommend_salary(self, job_description: Dict[str, Any], candidate: Dict[str, Any]) -> Dict[str, Any]:
        system_message = "You are an expert compensation analyst that provides data-driven salary recommendations based on Indian market rates, skills, and experience. All amounts should be in Indian Rupees (INR)."
        
        user_message = f"""Provide salary recommendation for this candidate and role in the INDIAN MARKET.

Job Description:
- Title: {job_description.get('title')}
- Location: {job_description.get('location')}
- Required Skills: {', '.join(job_description.get('required_skills', []))}
- Experience Required: {job_description.get('experience_required')}

Candidate:
- Experience: {candidate.get('experience')}
- Skills: {', '.join(candidate.get('skills', []))}
- Education: {candidate.get('education')}
- Current Company: {candidate.get('current_company')}

IMPORTANT: Base your recommendation on INDIAN MARKET salary standards. Provide amounts in Indian Rupees (INR) only.

Provide JSON response:
{{
  "market_salary_range": {{"min": 800000, "max": 1200000}},
  "recommended_salary_range": {{"min": 900000, "max": 1100000}},
  "suggested_offer": 1000000,
  "confidence_level": "High/Medium/Low",
  "reasoning": "Detailed explanation of the recommendation based on Indian market standards"
}}

Only return valid JSON, no markdown."""
        
        response = await self.generate_response(system_message, user_message, f"salary_{candidate.get('candidate_id')}")
        
        import json
        response_clean = response.strip()
        if response_clean.startswith("```json"):
            response_clean = response_clean[7:]
        if response_clean.startswith("```"):
            response_clean = response_clean[3:]
        if response_clean.endswith("```"):
            response_clean = response_clean[:-3]
        
        return json.loads(response_clean.strip())