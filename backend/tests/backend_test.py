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
