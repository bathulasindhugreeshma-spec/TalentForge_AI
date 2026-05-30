"""TalentForge AI - backend API tests"""
import os
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://talent-screen-ai-13.preview.emergentagent.com").rstrip("/")
TOKEN = "test_session_1780079481151"
H = {"Authorization": f"Bearer {TOKEN}"}


def test_root():
    r = requests.get(f"{BASE_URL}/api/")
    assert r.status_code == 200
    assert "TalentForge" in r.json().get("message", "")


def test_auth_me_unauth():
    r = requests.get(f"{BASE_URL}/api/auth/me")
    assert r.status_code == 401


def test_auth_me_ok():
    r = requests.get(f"{BASE_URL}/api/auth/me", headers=H)
    assert r.status_code == 200
    data = r.json()
    assert "user_id" in data
    assert data["email"].startswith("test.user.")


def test_dashboard_analytics():
    r = requests.get(f"{BASE_URL}/api/analytics/dashboard", headers=H)
    assert r.status_code == 200
    d = r.json()
    for k in ["total_jobs", "total_candidates", "total_resumes",
              "candidates_by_status", "score_distribution", "top_candidates"]:
        assert k in d


def test_jobs_crud():
    payload = {
        "title": "TEST_Senior Python Engineer",
        "description": "Build APIs",
        "requirements": "Python, FastAPI",
        "location": "Remote",
        "experience_required": "5+ years",
        "salary_range": "$120k-$150k",
        "skills_required": ["Python", "FastAPI"],
        "required_skills": ["Python", "FastAPI"],
        "responsibilities": ["Design & build APIs"],
        "qualifications": ["BS in CS"],
        "employment_type": "Full-time",
        "department": "Engineering",
    }
    # CREATE
    r = requests.post(f"{BASE_URL}/api/jobs", json=payload, headers=H)
    assert r.status_code == 200, r.text
    job = r.json()
    jid = job["job_id"]
    assert job["title"] == payload["title"]

    # GET single
    r = requests.get(f"{BASE_URL}/api/jobs/{jid}", headers=H)
    assert r.status_code == 200
    assert r.json()["title"] == payload["title"]

    # LIST
    r = requests.get(f"{BASE_URL}/api/jobs", headers=H)
    assert r.status_code == 200
    assert any(j["job_id"] == jid for j in r.json())

    # DELETE
    r = requests.delete(f"{BASE_URL}/api/jobs/{jid}", headers=H)
    assert r.status_code == 200

    # Verify removal
    r = requests.get(f"{BASE_URL}/api/jobs/{jid}", headers=H)
    assert r.status_code == 404


def test_candidates_list():
    r = requests.get(f"{BASE_URL}/api/candidates", headers=H)
    assert r.status_code == 200
    assert isinstance(r.json(), list)


def test_candidates_status_filter():
    r = requests.get(f"{BASE_URL}/api/candidates?status=Applied", headers=H)
    assert r.status_code == 200


def test_interviews_list():
    r = requests.get(f"{BASE_URL}/api/interviews", headers=H)
    assert r.status_code == 200


def test_resume_upload_invalid_format():
    files = {"files": ("test.txt", b"hello world", "text/plain")}
    r = requests.post(f"{BASE_URL}/api/resumes/upload", files=files, headers=H)
    assert r.status_code == 200
    res = r.json()["results"][0]
    assert res["status"] == "error"
    assert "Unsupported" in res["message"]


def test_invalid_token():
    r = requests.get(f"{BASE_URL}/api/jobs", headers={"Authorization": "Bearer invalid_xyz"})
    assert r.status_code == 401


# ============================================================
# Candidate DELETE + cascade delete tests
# ============================================================

def _seed_candidate_with_related():
    """Insert candidate + related rows directly in MongoDB for cascade tests.
    Uses sync pymongo so we avoid asyncio in pytest."""
    import os, uuid, datetime
    from pymongo import MongoClient
    from dotenv import load_dotenv
    load_dotenv("/app/backend/.env")
    cli = MongoClient(os.environ["MONGO_URL"])
    db = cli[os.environ["DB_NAME"]]
    uid = "test-user-1780079481151"
    cid = f"candidate_TEST_{uuid.uuid4().hex[:8]}"
    jid = f"job_TEST_{uuid.uuid4().hex[:8]}"
    now = datetime.datetime.now(datetime.timezone.utc)
    db.candidates.insert_one({"candidate_id": cid, "user_id": uid, "name": "TEST_Del Cand",
                              "email": f"TEST_{cid}@x.com", "phone": "1", "experience": "3 yrs",
                              "skills": ["py"], "education": "BS", "certifications": [],
                              "projects": [], "current_company": "X", "current_designation": "Dev",
                              "status": "Applied", "created_at": now, "updated_at": now})
    # Create a real file to verify deletion
    f_path = f"/app/backend/uploads/TEST_{cid}.pdf"
    with open(f_path, "wb") as fh:
        fh.write(b"%PDF-1.4 dummy")
    db.resumes.insert_one({"resume_id": f"resume_{cid}", "candidate_id": cid, "user_id": uid,
                           "file_name": "test.pdf", "file_path": f_path, "parsed_data": {},
                           "created_at": now})
    db.resume_scores.insert_one({"score_id": f"score_{cid}", "candidate_id": cid, "job_id": jid,
                                 "user_id": uid, "overall_score": 8.5, "skills_score": 8,
                                 "experience_score": 8, "education_score": 9, "summary": "ok",
                                 "strengths": [], "weaknesses": [], "created_at": now})
    db.interview_questions.insert_one({"questions_id": f"q_{cid}", "candidate_id": cid,
                                       "job_id": jid, "user_id": uid, "basic_questions": [],
                                       "medium_questions": [], "advanced_questions": [],
                                       "created_at": now})
    db.salary_recommendations.insert_one({"salary_id": f"sal_{cid}", "candidate_id": cid,
                                          "job_id": jid, "user_id": uid, "min_salary": 1,
                                          "max_salary": 2, "recommended_salary": 1.5,
                                          "currency": "USD", "reasoning": "", "created_at": now})
    db.interviews.insert_one({"interview_id": f"int_{cid}", "candidate_id": cid, "job_id": jid,
                              "user_id": uid, "interview_date": "2026-01-15",
                              "interview_time": "10:00 AM", "meeting_link": "x",
                              "status": "Scheduled", "created_at": now, "updated_at": now})
    db.communications.insert_one({"comm_id": f"comm_{cid}", "candidate_id": cid, "user_id": uid,
                                  "type": "Invitation Generated", "content": "x",
                                  "status": "Draft", "created_at": now})
    cli.close()
    return cid, jid, f_path


def test_delete_candidate_unauth():
    r = requests.delete(f"{BASE_URL}/api/candidates/anything_xyz")
    assert r.status_code == 401


def test_delete_candidate_not_found():
    r = requests.delete(f"{BASE_URL}/api/candidates/candidate_does_not_exist_zzz", headers=H)
    assert r.status_code == 404


def test_delete_candidate_cascade_and_analytics():
    import os as _os
    from pymongo import MongoClient
    from dotenv import load_dotenv
    load_dotenv("/app/backend/.env")
    cli = MongoClient(_os.environ["MONGO_URL"])
    db = cli[_os.environ["DB_NAME"]]

    cid, jid, f_path = _seed_candidate_with_related()

    # Capture pre-delete analytics
    pre = requests.get(f"{BASE_URL}/api/analytics/dashboard", headers=H).json()

    # Confirm seeded
    assert db.candidates.count_documents({"candidate_id": cid}) == 1
    assert db.resumes.count_documents({"candidate_id": cid}) == 1
    assert _os.path.exists(f_path)

    # DELETE
    r = requests.delete(f"{BASE_URL}/api/candidates/{cid}", headers=H)
    assert r.status_code == 200, r.text
    assert "deleted" in r.json().get("message", "").lower()

    # Verify all collections cleaned
    assert db.candidates.count_documents({"candidate_id": cid}) == 0
    assert db.resumes.count_documents({"candidate_id": cid}) == 0
    assert db.resume_scores.count_documents({"candidate_id": cid}) == 0
    assert db.interview_questions.count_documents({"candidate_id": cid}) == 0
    assert db.salary_recommendations.count_documents({"candidate_id": cid}) == 0
    assert db.interviews.count_documents({"candidate_id": cid}) == 0
    assert db.communications.count_documents({"candidate_id": cid}) == 0

    # Verify physical file removed
    assert not _os.path.exists(f_path), "Resume file should be removed from disk"

    # GET 404 after delete
    r = requests.get(f"{BASE_URL}/api/candidates/{cid}", headers=H)
    assert r.status_code == 404

    # Analytics counts should reduce by 1 for affected metrics
    post = requests.get(f"{BASE_URL}/api/analytics/dashboard", headers=H).json()
    assert post["total_candidates"] == pre["total_candidates"] - 1
    assert post["total_resumes"] == pre["total_resumes"] - 1
    assert post["total_interviews"] == pre["total_interviews"] - 1

    cli.close()


def test_delete_candidate_cross_user_isolation():
    """A user deleting another user's candidate id should get 404, not affect other user's data."""
    import os as _os, uuid, datetime
    from pymongo import MongoClient
    from dotenv import load_dotenv
    load_dotenv("/app/backend/.env")
    cli = MongoClient(_os.environ["MONGO_URL"])
    db = cli[_os.environ["DB_NAME"]]
    other_uid = f"TEST_other_user_{uuid.uuid4().hex[:6]}"
    cid = f"candidate_TEST_other_{uuid.uuid4().hex[:6]}"
    now = datetime.datetime.now(datetime.timezone.utc)
    db.candidates.insert_one({"candidate_id": cid, "user_id": other_uid, "name": "TEST_Other",
                              "email": "other@x.com", "phone": "", "experience": "",
                              "skills": [], "education": "", "certifications": [],
                              "projects": [], "current_company": "", "current_designation": "",
                              "status": "Applied", "created_at": now, "updated_at": now})

    r = requests.delete(f"{BASE_URL}/api/candidates/{cid}", headers=H)
    assert r.status_code == 404
    # Other user's candidate still exists
    assert db.candidates.count_documents({"candidate_id": cid}) == 1
    # Cleanup
    db.candidates.delete_one({"candidate_id": cid})
    cli.close()
