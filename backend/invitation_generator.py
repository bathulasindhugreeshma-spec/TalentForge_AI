import os
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib import colors
from datetime import datetime

class InvitationGenerator:
    @staticmethod
    def generate_invitation_content(candidate_name: str, job_title: str, interview_date: str, interview_time: str, meeting_link: str, company_name: str = "TalentForge AI") -> dict:
        """Generate invitation email content"""
        subject = f"Interview Invitation - {job_title} Position"
        
        body = f"""Dear {candidate_name},

We are pleased to invite you for an interview for the {job_title} position at {company_name}.

Interview Details:
- Date: {interview_date}
- Time: {interview_time}
- Meeting Link: {meeting_link}

Please join the meeting at the scheduled time using the link provided above.

We look forward to speaking with you.

Best regards,
TalentForge AI Recruitment Team"""
        
        return {
            "subject": subject,
            "body": body,
            "interview_date": interview_date,
            "interview_time": interview_time,
            "meeting_link": meeting_link
        }
    
    @staticmethod
    def generate_pdf(candidate_name: str, job_title: str, interview_date: str, interview_time: str, meeting_link: str, output_path: str):
        """Generate interview invitation PDF"""
        doc = SimpleDocTemplate(output_path, pagesize=letter)
        story = []
        styles = getSampleStyleSheet()
        
        title_style = ParagraphStyle(
            'CustomTitle',
            parent=styles['Heading1'],
            fontSize=24,
            textColor=colors.HexColor('#3B82F6'),
            spaceAfter=30,
        )
        
        title = Paragraph("Interview Invitation", title_style)
        story.append(title)
        story.append(Spacer(1, 0.2*inch))
        
        content = f"""<b>Dear {candidate_name},</b><br/><br/>
        We are pleased to invite you for an interview for the <b>{job_title}</b> position at TalentForge AI.<br/><br/>
        <b>Interview Details:</b><br/>
        Date: {interview_date}<br/>
        Time: {interview_time}<br/>
        Meeting Link: <a href="{meeting_link}">{meeting_link}</a><br/><br/>
        Please join the meeting at the scheduled time using the link provided above.<br/><br/>
        We look forward to speaking with you.<br/><br/>
        Best regards,<br/>
        TalentForge AI Recruitment Team
        """
        
        para = Paragraph(content, styles['Normal'])
        story.append(para)
        
        doc.build(story)
        return output_path