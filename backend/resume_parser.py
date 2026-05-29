import os
import re
from typing import Dict, Any, List
import PyPDF2
from docx import Document
from ai_services import AIService

class ResumeParser:
    def __init__(self):
        self.ai_service = AIService()
    
    def extract_text_from_pdf(self, file_path: str) -> str:
        """Extract text from PDF file"""
        text = ""
        try:
            with open(file_path, 'rb') as file:
                pdf_reader = PyPDF2.PdfReader(file)
                for page in pdf_reader.pages:
                    text += page.extract_text()
        except Exception as e:
            print(f"Error extracting PDF: {e}")
        return text
    
    def extract_text_from_docx(self, file_path: str) -> str:
        """Extract text from DOCX file"""
        text = ""
        try:
            doc = Document(file_path)
            for para in doc.paragraphs:
                text += para.text + "\n"
        except Exception as e:
            print(f"Error extracting DOCX: {e}")
        return text
    
    def extract_text(self, file_path: str) -> str:
        """Extract text based on file extension"""
        ext = os.path.splitext(file_path)[1].lower()
        if ext == '.pdf':
            return self.extract_text_from_pdf(file_path)
        elif ext in ['.doc', '.docx']:
            return self.extract_text_from_docx(file_path)
        return ""
    
    def extract_email(self, text: str) -> str:
        """Extract email using regex"""
        pattern = r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b'
        matches = re.findall(pattern, text)
        return matches[0] if matches else ""
    
    def extract_phone(self, text: str) -> str:
        """Extract phone number using regex"""
        pattern = r'[\+]?[(]?[0-9]{1,4}[)]?[-\s\.]?[(]?[0-9]{1,4}[)]?[-\s\.]?[0-9]{1,4}[-\s\.]?[0-9]{1,9}'
        matches = re.findall(pattern, text)
        return matches[0] if matches else ""
    
    async def parse_with_ai(self, text: str) -> Dict[str, Any]:
        """Parse resume using AI"""
        system_message = "You are an expert resume parser. Extract structured information from resumes accurately."
        
        user_message = f"""Parse this resume and extract information.

Resume Text:
{text[:4000]}

Extract and return JSON:
{{
  "name": "Full name",
  "email": "email@example.com",
  "phone": "+1234567890",
  "experience": "5 years" or "Entry Level",
  "skills": ["skill1", "skill2"],
  "education": "Highest degree and institution",
  "certifications": ["cert1", "cert2"],
  "projects": ["project1", "project2"],
  "current_company": "Company name",
  "current_designation": "Job title"
}}

Only return valid JSON, no markdown."""
        
        response = await self.ai_service.generate_response(system_message, user_message, "resume_parse")
        
        import json
        response_clean = response.strip()
        if response_clean.startswith("```json"):
            response_clean = response_clean[7:]
        if response_clean.startswith("```"):
            response_clean = response_clean[3:]
        if response_clean.endswith("```"):
            response_clean = response_clean[:-3]
        
        return json.loads(response_clean.strip())
    
    async def parse_resume(self, file_path: str) -> Dict[str, Any]:
        """Main parsing method combining simple extraction and AI"""
        text = self.extract_text(file_path)
        
        if not text:
            return {}
        
        email = self.extract_email(text)
        phone = self.extract_phone(text)
        
        ai_data = await self.parse_with_ai(text)
        
        if not ai_data.get('email') and email:
            ai_data['email'] = email
        if not ai_data.get('phone') and phone:
            ai_data['phone'] = phone
        
        return ai_data