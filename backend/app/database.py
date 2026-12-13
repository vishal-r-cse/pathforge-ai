"""SQLite persistence layer for PathForge AI."""

from __future__ import annotations

import json
import sqlite3
from pathlib import Path
from typing import Any

DB_PATH = Path(__file__).resolve().parent.parent / "pathforge.db"


def get_connection() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    conn = get_connection()
    cur = conn.cursor()

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS students (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            student_code TEXT UNIQUE NOT NULL,
            full_name TEXT NOT NULL,
            email TEXT NOT NULL,
            branch TEXT NOT NULL,
            degree TEXT NOT NULL,
            semester INTEGER NOT NULL DEFAULT 7,
            cgpa REAL NOT NULL,
            attendance_pct REAL NOT NULL,
            coding_hours_per_week REAL NOT NULL,
            projects_completed INTEGER NOT NULL,
            internships INTEGER NOT NULL,
            hackathons_participated INTEGER NOT NULL,
            aptitude_score REAL NOT NULL,
            communication_score REAL NOT NULL,
            active_backlogs INTEGER NOT NULL,
            certifications INTEGER NOT NULL,
            skills_json TEXT NOT NULL DEFAULT '[]',
            target_role TEXT NOT NULL DEFAULT 'AI / Machine Learning Engineer',
            github_username TEXT DEFAULT '',
            placement_probability REAL DEFAULT 0.0,
            projected_score REAL DEFAULT 0.0,
            risk_tier TEXT DEFAULT 'Moderate',
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        )
        """
    )

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS resume_analyses (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            candidate_name TEXT NOT NULL,
            target_role TEXT NOT NULL,
            ats_score INTEGER NOT NULL,
            keyword_match_pct REAL NOT NULL,
            matched_skills_json TEXT NOT NULL,
            missing_skills_json TEXT NOT NULL,
            summary TEXT NOT NULL,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        )
        """
    )

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS learning_paths (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            student_name TEXT NOT NULL,
            target_role TEXT NOT NULL,
            weeks_total INTEGER NOT NULL,
            modules_json TEXT NOT NULL,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        )
        """
    )

    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS interview_sessions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            target_role TEXT NOT NULL,
            interview_type TEXT NOT NULL,
            difficulty TEXT NOT NULL,
            question TEXT NOT NULL,
            user_answer TEXT NOT NULL,
            overall_score INTEGER NOT NULL,
            feedback_json TEXT NOT NULL,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        )
        """
    )

    conn.commit()
    conn.close()


def seed_initial_students(predict_fn) -> None:
    """Seed realistic cohort records on first boot so dashboards & student management are rich immediately."""
    conn = get_connection()
    count = conn.execute("SELECT COUNT(*) FROM students").fetchone()[0]
    if count > 0:
        conn.close()
        return

    starter_students: list[dict[str, Any]] = [
        {
            "student_code": "PF-2026-001",
            "full_name": "Aarav Sharma",
            "email": "aarav.sharma@pathforge.edu",
            "branch": "Computer Science",
            "degree": "B.Tech",
            "semester": 7,
            "cgpa": 8.75,
            "attendance_pct": 91.0,
            "coding_hours_per_week": 18.5,
            "projects_completed": 5,
            "internships": 2,
            "hackathons_participated": 4,
            "aptitude_score": 84.0,
            "communication_score": 82.0,
            "active_backlogs": 0,
            "certifications": 4,
            "skills": ["python", "scikit-learn", "fastapi", "react", "sql", "docker", "llm"],
            "target_role": "AI / Machine Learning Engineer",
            "github_username": "tiangolo",
        },
        {
            "student_code": "PF-2026-002",
            "full_name": "Priya Nair",
            "email": "priya.nair@pathforge.edu",
            "branch": "Data Science & AI",
            "degree": "B.Tech",
            "semester": 7,
            "cgpa": 9.10,
            "attendance_pct": 94.0,
            "coding_hours_per_week": 20.0,
            "projects_completed": 6,
            "internships": 2,
            "hackathons_participated": 5,
            "aptitude_score": 88.0,
            "communication_score": 86.0,
            "active_backlogs": 0,
            "certifications": 5,
            "skills": ["python", "pytorch", "pandas", "sql", "nlp", "rag", "tableau"],
            "target_role": "AI / Machine Learning Engineer",
            "github_username": "",
        },
        {
            "student_code": "PF-2026-003",
            "full_name": "Rohan Kulkarni",
            "email": "rohan.k@pathforge.edu",
            "branch": "Information Technology",
            "degree": "B.Tech",
            "semester": 7,
            "cgpa": 7.35,
            "attendance_pct": 79.0,
            "coding_hours_per_week": 11.0,
            "projects_completed": 3,
            "internships": 1,
            "hackathons_participated": 2,
            "aptitude_score": 71.0,
            "communication_score": 74.0,
            "active_backlogs": 0,
            "certifications": 2,
            "skills": ["javascript", "react", "node.js", "sql", "git", "tailwind css"],
            "target_role": "Full-Stack Software Engineer",
            "github_username": "",
        },
        {
            "student_code": "PF-2026-004",
            "full_name": "Ananya Verma",
            "email": "ananya.v@pathforge.edu",
            "branch": "Electronics & Comm",
            "degree": "B.Tech",
            "semester": 6,
            "cgpa": 6.45,
            "attendance_pct": 68.0,
            "coding_hours_per_week": 6.5,
            "projects_completed": 1,
            "internships": 0,
            "hackathons_participated": 1,
            "aptitude_score": 58.0,
            "communication_score": 66.0,
            "active_backlogs": 2,
            "certifications": 1,
            "skills": ["python", "excel", "sql", "communication"],
            "target_role": "Data Scientist & Analytics Engineer",
            "github_username": "",
        },
        {
            "student_code": "PF-2026-005",
            "full_name": "Kabir Mehta",
            "email": "kabir.mehta@pathforge.edu",
            "branch": "Computer Science",
            "degree": "M.Tech",
            "semester": 3,
            "cgpa": 8.40,
            "attendance_pct": 88.0,
            "coding_hours_per_week": 16.0,
            "projects_completed": 4,
            "internships": 1,
            "hackathons_participated": 3,
            "aptitude_score": 81.0,
            "communication_score": 79.0,
            "active_backlogs": 0,
            "certifications": 3,
            "skills": ["linux", "docker", "kubernetes", "aws", "python", "ci/cd", "terraform"],
            "target_role": "Cloud & DevOps / MLOps Engineer",
            "github_username": "",
        },
        {
            "student_code": "PF-2026-006",
            "full_name": "Sneha Reddy",
            "email": "sneha.reddy@pathforge.edu",
            "branch": "Information Technology",
            "degree": "BCA/MCA",
            "semester": 5,
            "cgpa": 7.90,
            "attendance_pct": 84.0,
            "coding_hours_per_week": 14.0,
            "projects_completed": 3,
            "internships": 1,
            "hackathons_participated": 2,
            "aptitude_score": 75.0,
            "communication_score": 88.0,
            "active_backlogs": 0,
            "certifications": 3,
            "skills": ["product strategy", "figma", "sql", "analytics", "a/b testing", "agile"],
            "target_role": "Associate Product Manager (AI & SaaS)",
            "github_username": "",
        },
    ]

    for s in starter_students:
        pred = predict_fn(s)
        conn.execute(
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
                s["student_code"],
                s["full_name"],
                s["email"],
                s["branch"],
                s["degree"],
                s["semester"],
                s["cgpa"],
                s["attendance_pct"],
                s["coding_hours_per_week"],
                s["projects_completed"],
                s["internships"],
                s["hackathons_participated"],
                s["aptitude_score"],
                s["communication_score"],
                s["active_backlogs"],
                s["certifications"],
                json.dumps(s["skills"]),
                s["target_role"],
                s["github_username"],
                pred["placement_probability"],
                pred["projected_score"],
                pred["risk_tier"],
            ),
        )

    conn.commit()
    conn.close()
