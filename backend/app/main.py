"""FastAPI application entrypoint for PathForge AI."""

from __future__ import annotations

import json
import os
from io import BytesIO
from typing import Any

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pypdf import PdfReader

from app.ai_service import (
    ADMISSIONS_KB,
    CAREER_TRACKS,
    analyze_resume,
    answer_admission_query,
    check_admission_eligibility,
    evaluate_interview_answer,
    fetch_github_profile,
    gemini_status,
    generate_interview_question,
    generate_learning_path,
    recommend_careers,
)
from app.database import get_connection, init_db, seed_initial_students
from app.ml_service import get_model_metrics, load_models, predict_student_outcome
from app.schemas import (
    AdmissionEligibilityRequest,
    AdmissionQueryRequest,
    CareerRecommendRequest,
    InterviewEvaluateRequest,
    InterviewQuestionRequest,
    LearningModuleToggle,
    LearningPathRequest,
    ResumeAnalyzeRequest,
    StudentCreate,
    StudentFeatures,
)

app = FastAPI(
    title="PathForge AI — Education & Career Intelligence API",
    description="SVC Buildathon 2026 (Problem Statement 01) Backend API",
    version="1.0.0",
)

cors_origins = [
    o.strip()
    for o in os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",")
    if o.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def on_startup() -> None:
    init_db()
    load_models()
    seed_initial_students(predict_student_outcome)


def _row_to_student(row) -> dict[str, Any]:
    d = dict(row)
    d["skills"] = json.loads(d.pop("skills_json", "[]"))
    return d


@app.get("/api/health")
def health() -> dict[str, Any]:
    return {
        "status": "ok",
        "service": "PathForge AI",
        **gemini_status(),
    }


@app.get("/api/dashboard/summary")
def dashboard_summary() -> dict[str, Any]:
    conn = get_connection()
    students = [_row_to_student(r) for r in conn.execute("SELECT * FROM students ORDER BY id DESC").fetchall()]
    resumes = conn.execute("SELECT * FROM resume_analyses ORDER BY id DESC LIMIT 5").fetchall()
    interviews = conn.execute("SELECT * FROM interview_sessions ORDER BY id DESC LIMIT 5").fetchall()
    paths = conn.execute("SELECT * FROM learning_paths ORDER BY id DESC LIMIT 3").fetchall()
    conn.close()

    total = len(students)
    avg_placement = round(sum(s["placement_probability"] for s in students) / max(total, 1), 1)
    avg_cgpa = round(sum(s["cgpa"] for s in students) / max(total, 1), 2)
    ready_count = sum(1 for s in students if s["placement_probability"] >= 75)
    at_risk_count = sum(1 for s in students if s["placement_probability"] < 48)

    branch_stats: dict[str, list[float]] = {}
    for s in students:
        branch_stats.setdefault(s["branch"], []).append(s["placement_probability"])

    branch_breakdown = [
        {
            "branch": b,
            "avg_readiness": round(sum(vals) / len(vals), 1),
            "students": len(vals),
        }
        for b, vals in branch_stats.items()
    ]

    return {
        "kpis": {
            "total_students": total,
            "avg_placement_readiness": avg_placement,
            "avg_cgpa": avg_cgpa,
            "placement_ready_count": ready_count,
            "at_risk_count": at_risk_count,
            "resumes_analyzed": len(resumes),
            "interviews_completed": len(interviews),
        },
        "branch_breakdown": branch_breakdown,
        "recent_students": students[:6],
        "recent_resumes": [dict(r) for r in resumes],
        "recent_interviews": [dict(i) for i in interviews],
        "active_learning_paths": len(paths),
        "model_metrics": get_model_metrics(),
    }


@app.get("/api/ml/metrics")
def ml_metrics() -> dict[str, Any]:
    return get_model_metrics()


@app.post("/api/ml/predict")
def ml_predict(payload: StudentFeatures) -> dict[str, Any]:
    return predict_student_outcome(payload.model_dump())


@app.get("/api/students")
def list_students(search: str = "", branch: str = "") -> list[dict[str, Any]]:
    conn = get_connection()
    rows = conn.execute("SELECT * FROM students ORDER BY id DESC").fetchall()
    conn.close()
    students = [_row_to_student(r) for r in rows]

    if search.strip():
        q = search.strip().lower()
        students = [
            s
            for s in students
            if q in s["full_name"].lower() or q in s["student_code"].lower() or q in s["target_role"].lower()
        ]
    if branch.strip() and branch != "All":
        students = [s for s in students if s["branch"] == branch]
    return students


@app.post("/api/students")
def create_student(payload: StudentCreate) -> dict[str, Any]:
    data = payload.model_dump()
    pred = predict_student_outcome(data)

    conn = get_connection()
    next_num = conn.execute("SELECT COALESCE(MAX(id), 0) + 1 FROM students").fetchone()[0]
    student_code = f"PF-2026-{next_num:03d}"

    cur = conn.execute(
        """
        INSERT INTO students (
            student_code, full_name, email, branch, degree, semester, cgpa,
            attendance_pct, coding_hours_per_week, projects_completed, internships,
            hackathons_participated, aptitude_score, communication_score,
            active_backlogs, certifications, skills_json, target_role,
            github_username, placement_probability, projected_score, risk_tier
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            student_code,
            data["full_name"],
            data["email"],
            data["branch"],
            data["degree"],
            data["semester"],
            data["cgpa"],
            data["attendance_pct"],
            data["coding_hours_per_week"],
            data["projects_completed"],
            data["internships"],
            data["hackathons_participated"],
            data["aptitude_score"],
            data["communication_score"],
            data["active_backlogs"],
            data["certifications"],
            json.dumps(data["skills"]),
            data["target_role"],
            data["github_username"],
            pred["placement_probability"],
            pred["projected_score"],
            pred["risk_tier"],
        ),
    )
    conn.commit()
    row = conn.execute("SELECT * FROM students WHERE id = ?", (cur.lastrowid,)).fetchone()
    conn.close()
    return {"student": _row_to_student(row), "prediction": pred}


@app.delete("/api/students/{student_id}")
def delete_student(student_id: int) -> dict[str, Any]:
    conn = get_connection()
    cur = conn.execute("DELETE FROM students WHERE id = ?", (student_id,))
    conn.commit()
    conn.close()
    if cur.rowcount == 0:
        raise HTTPException(status_code=404, detail="Student not found")
    return {"deleted": True, "id": student_id}


def _save_resume_result(result: dict[str, Any]) -> None:
    conn = get_connection()
    conn.execute(
        """
        INSERT INTO resume_analyses (
            candidate_name, target_role, ats_score, keyword_match_pct,
            matched_skills_json, missing_skills_json, summary
        ) VALUES (?, ?, ?, ?, ?, ?, ?)
        """,
        (
            result["candidate_name"],
            result["target_role"],
            result["ats_score"],
            result["keyword_match_pct"],
            json.dumps(result["matched_skills"]),
            json.dumps(result["missing_skills"]),
            result["executive_summary"],
        ),
    )
    conn.commit()
    conn.close()


@app.post("/api/resume/analyze")
def resume_analyze_text(payload: ResumeAnalyzeRequest) -> dict[str, Any]:
    result = analyze_resume(
        candidate_name=payload.candidate_name,
        target_role=payload.target_role,
        resume_text=payload.resume_text,
        job_description=payload.job_description,
    )
    _save_resume_result(result)
    return result


@app.post("/api/resume/analyze-pdf")
async def resume_analyze_pdf(
    file: UploadFile = File(...),
    candidate_name: str = Form("Candidate"),
    target_role: str = Form("AI / Machine Learning Engineer"),
    job_description: str = Form(""),
) -> dict[str, Any]:
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Please upload a valid PDF resume.")

    raw = await file.read()
    try:
        reader = PdfReader(BytesIO(raw))
        extracted = "\n".join((page.extract_text() or "") for page in reader.pages).strip()
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Could not parse PDF: {exc}")

    if len(extracted) < 25:
        raise HTTPException(status_code=400, detail="Uploaded PDF appears empty or image-only. Paste text instead.")

    result = analyze_resume(
        candidate_name=candidate_name,
        target_role=target_role,
        resume_text=extracted,
        job_description=job_description,
    )
    result["extracted_preview"] = extracted[:600]
    _save_resume_result(result)
    return result


@app.get("/api/careers/tracks")
def career_tracks() -> list[dict[str, Any]]:
    return CAREER_TRACKS


@app.post("/api/careers/recommend")
def career_recommend(payload: CareerRecommendRequest) -> dict[str, Any]:
    return recommend_careers(
        skills=payload.skills,
        cgpa=payload.cgpa,
        interests=payload.interests,
        branch=payload.branch,
    )


@app.get("/api/learning-paths")
def list_learning_paths() -> list[dict[str, Any]]:
    conn = get_connection()
    rows = conn.execute("SELECT * FROM learning_paths ORDER BY id DESC").fetchall()
    conn.close()
    items = []
    for r in rows:
        d = dict(r)
        d["modules"] = json.loads(d.pop("modules_json", "[]"))
        items.append(d)
    return items


@app.post("/api/learning-paths/generate")
def create_learning_path(payload: LearningPathRequest) -> dict[str, Any]:
    plan = generate_learning_path(
        student_name=payload.student_name,
        target_role=payload.target_role,
        current_skills=payload.current_skills,
        hours_per_week=payload.hours_per_week,
        weeks_total=payload.weeks_total,
    )
    conn = get_connection()
    cur = conn.execute(
        "INSERT INTO learning_paths (student_name, target_role, weeks_total, modules_json) VALUES (?, ?, ?, ?)",
        (plan["student_name"], plan["target_role"], plan["weeks_total"], json.dumps(plan["modules"])),
    )
    conn.commit()
    path_id = cur.lastrowid
    conn.close()
    plan["id"] = path_id
    return plan


@app.patch("/api/learning-paths/toggle")
def toggle_learning_module(payload: LearningModuleToggle) -> dict[str, Any]:
    conn = get_connection()
    row = conn.execute("SELECT * FROM learning_paths WHERE id = ?", (payload.path_id,)).fetchone()
    if not row:
        conn.close()
        raise HTTPException(status_code=404, detail="Learning path not found")

    modules = json.loads(row["modules_json"])
    for m in modules:
        if m.get("week") == payload.week_number:
            m["completed"] = payload.completed
    conn.execute("UPDATE learning_paths SET modules_json = ? WHERE id = ?", (json.dumps(modules), payload.path_id))
    conn.commit()
    conn.close()
    return {"id": payload.path_id, "modules": modules}


@app.post("/api/interview/question")
def interview_question(payload: InterviewQuestionRequest) -> dict[str, Any]:
    return generate_interview_question(
        target_role=payload.target_role,
        interview_type=payload.interview_type,
        difficulty=payload.difficulty,
        focus_topic=payload.focus_topic,
    )


@app.post("/api/interview/evaluate")
def interview_evaluate(payload: InterviewEvaluateRequest) -> dict[str, Any]:
    evaluation = evaluate_interview_answer(
        target_role=payload.target_role,
        interview_type=payload.interview_type,
        difficulty=payload.difficulty,
        question=payload.question,
        answer=payload.answer,
    )
    conn = get_connection()
    conn.execute(
        """
        INSERT INTO interview_sessions (
            target_role, interview_type, difficulty, question, user_answer, overall_score, feedback_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?)
        """,
        (
            payload.target_role,
            payload.interview_type,
            payload.difficulty,
            payload.question,
            payload.answer,
            evaluation["overall_score"],
            json.dumps(evaluation),
        ),
    )
    conn.commit()
    conn.close()
    return evaluation


@app.get("/api/interview/history")
def interview_history() -> list[dict[str, Any]]:
    conn = get_connection()
    rows = conn.execute("SELECT * FROM interview_sessions ORDER BY id DESC LIMIT 10").fetchall()
    conn.close()
    out = []
    for r in rows:
        d = dict(r)
        d["feedback"] = json.loads(d.pop("feedback_json", "{}"))
        out.append(d)
    return out


@app.get("/api/admissions/programs")
def admissions_programs() -> list[dict[str, Any]]:
    return ADMISSIONS_KB


@app.post("/api/admissions/eligibility")
def admissions_eligibility(payload: AdmissionEligibilityRequest) -> list[dict[str, Any]]:
    return check_admission_eligibility(
        cgpa=payload.cgpa,
        preferred_region=payload.preferred_region,
        degree_level=payload.degree_level,
    )


@app.post("/api/admissions/ask")
def admissions_ask(payload: AdmissionQueryRequest) -> dict[str, Any]:
    return answer_admission_query(
        question=payload.question,
        cgpa=payload.cgpa,
        exam_score=payload.exam_score or "",
        preferred_region=payload.preferred_region or "Any",
        budget_level=payload.budget_level or "Flexible",
        target_degree=payload.target_degree or "Postgraduate",
    )


@app.get("/api/integrations/github/{username}")
async def github_profile(username: str) -> dict[str, Any]:
    try:
        return await fetch_github_profile(username)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except RuntimeError as exc:
        raise HTTPException(status_code=502, detail=str(exc))
