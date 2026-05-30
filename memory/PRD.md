# TalentForge AI — Product Requirements Document

## Original Problem Statement
Build "TalentForge AI", an MVP AI-powered Recruitment Management Platform.
Focus areas: Job Description Management, Resume Upload/Parsing, AI Resume Screening, Candidate Ranking/Profile, AI Interview Question Gen, AI Salary Recommendation, Interview Scheduling/Invitation Gen, Communication Tracking, Interview Feedback, and Hiring Analytics.

## Constraints
- Auth: Google OAuth ONLY (Emergent-managed).
- Stack: MongoDB, FastAPI, React, Tailwind CSS, Shadcn UI.
- Design: Premium SaaS (Linear/Stripe/Greenhouse inspired).
- No real email sending — invitations are mocked / marked-as-sent.

## Architecture
- Backend: `/app/backend` (FastAPI + Motor)
- Frontend: `/app/frontend` (React CRA + Tailwind + Shadcn)
- AI: LiteLLM via Emergent integrations (Emergent LLM Key)
- Auth: Emergent Google OAuth → HttpOnly `session_token` cookie

## Implemented Features
- Google OAuth login + protected routes
- Job CRUD (`/api/jobs`)
- Resume upload + parse (PDF/DOCX) → Candidate record
- Candidates listing + filter by status + search
- AI Analysis: Score, Interview questions (basic/medium/advanced + coding), Salary in INR
- Candidate Select / Reject flow (custom Shadcn dialogs, no `window.confirm`)
- **Delete Candidate (Feb 2026):** Full cascade delete across resumes, resume_scores, interview_questions, salary_recommendations, interviews, communications + physical resume files. Available from Candidates list, Candidate Profile, and Interviews page. Analytics auto-update.
- Interview invitation generation + slot conflict detection (basic) + mark-as-sent
- Communications tracking
- Analytics Dashboard (jobs, candidates, resumes, selected, interviews, status breakdown, score distribution, top candidates)

## API Endpoints (key)
- `POST /api/auth/session`, `GET /api/auth/me`, `POST /api/auth/logout`
- `POST/GET/PUT/DELETE /api/jobs`, `GET /api/jobs/{id}`
- `POST /api/resumes/upload`
- `GET /api/candidates`, `GET /api/candidates/{id}`, `PUT /api/candidates/{id}/status`
- **`DELETE /api/candidates/{id}` — cascade delete (NEW)**
- `POST /api/ai/analyze-candidate`, `/api/ai/score-resume`, `/api/ai/interview-questions`, `/api/ai/salary-recommendation`
- `POST /api/interviews/generate-invitation`, `POST /api/interviews/{id}/mark-sent`, `GET /api/interviews`
- `GET /api/communications/{candidate_id}`
- `GET /api/analytics/dashboard`

## Data Models (MongoDB)
- `users`, `user_sessions`, `job_descriptions`, `candidates`, `resumes`, `resume_scores`, `interview_questions`, `salary_recommendations`, `interviews`, `communications`

## Changelog
- **2026-02:** Added cascade-delete candidate feature (backend endpoint + 3 frontend entry points + confirmation dialogs). 14/14 backend tests pass, 3/3 frontend flows verified.

## Backlog (Prioritized)
### P0
- Drag-and-drop Kanban board for Hiring Pipeline (Applied → AI Reviewed → Interview Scheduled → Selected/Rejected)
- Interview Feedback Form (Technical / Communication / Problem-Solving ratings + notes)
- Finish mobile responsiveness in `Communications.js` and lower sections of `CandidateProfile.js`

### P1
- Robust PDF/DOCX parsing (PyPDF2 / docx) beyond LLM extraction
- Stronger interview slot conflict detection (overlapping windows, not just exact time match)
- Refactor `server.py` into `/app/backend/routes/` per-domain routers

### P2
- DialogDescription / aria-describedby for all Radix Dialogs (a11y nit)
- Move `logger` initialization to top of `server.py` for cleaner ordering
- Soft-delete + 30-day restore window for accidentally deleted candidates

## Test Status
- `/app/test_reports/iteration_1.json` — earlier regression
- `/app/test_reports/iteration_2.json` — Delete feature: 14/14 backend, 3/3 frontend ✅
- `/app/backend/tests/backend_test.py` — pytest suite
