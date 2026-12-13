"""End-to-end FastAPI test suite for PathForge AI."""

from __future__ import annotations

import sys
from pathlib import Path

from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))

from app.main import app  # noqa: E402


def run_all_tests() -> None:
    with TestClient(app) as client:
        r = client.get("/api/health")
        assert r.status_code == 200 and r.json()["status"] == "ok"

        r = client.get("/api/dashboard/summary")
        assert r.status_code == 200
        assert r.json()["kpis"]["total_students"] >= 6

        r = client.post(
            "/api/ml/predict",
            json={
                "branch": "Computer Science",
                "degree": "B.Tech",
                "cgpa": 8.6,
                "attendance_pct": 90.0,
                "coding_hours_per_week": 18.0,
                "projects_completed": 5,
                "internships": 2,
                "hackathons_participated": 3,
                "aptitude_score": 82.0,
                "communication_score": 80.0,
                "active_backlogs": 0,
                "certifications": 3,
            },
        )
        assert r.status_code == 200
        pred = r.json()
        assert 0 <= pred["placement_probability"] <= 100
        assert pred["projected_score"] > 50

        r = client.post(
            "/api/resume/analyze",
            json={
                "candidate_name": "Test Candidate",
                "target_role": "AI / Machine Learning Engineer",
                "resume_text": (
                    "Skills: Python, Scikit-Learn, FastAPI, SQL, Docker, NLP. "
                    "Experience: Built ML API reducing latency by 35%. Education: B.Tech CS CGPA 8.5."
                ),
            },
        )
        assert r.status_code == 200
        assert r.json()["ats_score"] > 40

        r = client.post(
            "/api/careers/recommend",
            json={
                "skills": ["python", "scikit-learn", "sql", "fastapi"],
                "cgpa": 8.4,
                "interests": ["AI", "Machine Learning"],
                "branch": "Computer Science",
            },
        )
        assert r.status_code == 200
        assert len(r.json()["recommendations"]) >= 5

        r = client.post(
            "/api/learning-paths/generate",
            json={
                "student_name": "Test Candidate",
                "target_role": "AI / Machine Learning Engineer",
                "current_skills": ["python", "sql"],
                "hours_per_week": 10,
                "weeks_total": 4,
            },
        )
        assert r.status_code == 200
        path_id = r.json()["id"]
        assert len(r.json()["modules"]) == 4

        r = client.patch(
            "/api/learning-paths/toggle",
            json={"path_id": path_id, "week_number": 1, "completed": True},
        )
        assert r.status_code == 200
        assert r.json()["modules"][0]["completed"] is True

        r = client.post(
            "/api/interview/question",
            json={
                "target_role": "AI / Machine Learning Engineer",
                "interview_type": "Technical",
                "difficulty": "Intermediate",
            },
        )
        assert r.status_code == 200
        q_text = r.json()["question"]

        r = client.post(
            "/api/interview/evaluate",
            json={
                "target_role": "AI / Machine Learning Engineer",
                "interview_type": "Technical",
                "difficulty": "Intermediate",
                "question": q_text,
                "answer": "First I establish baseline metrics and latency budgets, then separate data validation from inference caching to reduce p95 latency by 38%.",
            },
        )
        assert r.status_code == 200
        assert r.json()["overall_score"] >= 50

        r = client.post(
            "/api/admissions/ask",
            json={
                "question": "Which AI master's programs in India fit my CGPA?",
                "cgpa": 8.3,
                "preferred_region": "India",
            },
        )
        assert r.status_code == 200
        assert len(r.json()["matched_programs"]) >= 1

    print("ALL API INTEGRATION TESTS PASSED!")


if __name__ == "__main__":
    run_all_tests()
