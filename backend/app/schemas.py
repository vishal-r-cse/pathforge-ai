"""Pydantic request and response schemas for PathForge AI."""

from __future__ import annotations

from typing import Any, Optional
from pydantic import BaseModel, Field


class StudentFeatures(BaseModel):
    branch: str = Field(default="Computer Science")
    degree: str = Field(default="B.Tech")
    cgpa: float = Field(default=8.2, ge=0.0, le=10.0)
    attendance_pct: float = Field(default=85.0, ge=0.0, le=100.0)
    coding_hours_per_week: float = Field(default=15.0, ge=0.0, le=60.0)
    projects_completed: int = Field(default=4, ge=0, le=30)
    internships: int = Field(default=1, ge=0, le=10)
    hackathons_participated: int = Field(default=2, ge=0, le=30)
    aptitude_score: float = Field(default=78.0, ge=0.0, le=100.0)
    communication_score: float = Field(default=76.0, ge=0.0, le=100.0)
    active_backlogs: int = Field(default=0, ge=0, le=15)
    certifications: int = Field(default=3, ge=0, le=20)


class StudentCreate(StudentFeatures):
    full_name: str = Field(..., min_length=2, max_length=100)
    email: str = Field(..., min_length=5, max_length=120)
    semester: int = Field(default=7, ge=1, le=10)
    skills: list[str] = Field(default_factory=list)
    target_role: str = Field(default="AI / Machine Learning Engineer")
    github_username: str = Field(default="")


class ResumeAnalyzeRequest(BaseModel):
    candidate_name: str = Field(default="Candidate")
    target_role: str = Field(default="AI / Machine Learning Engineer")
    resume_text: str = Field(..., min_length=20)
    job_description: str = Field(default="")


class CareerRecommendRequest(BaseModel):
    skills: list[str] = Field(default_factory=list)
    cgpa: float = Field(default=8.0, ge=0.0, le=10.0)
    interests: list[str] = Field(default_factory=list)
    branch: str = Field(default="Computer Science")


class LearningPathRequest(BaseModel):
    student_name: str = Field(default="Aarav Sharma")
    target_role: str = Field(default="AI / Machine Learning Engineer")
    current_skills: list[str] = Field(default_factory=list)
    hours_per_week: int = Field(default=12, ge=2, le=40)
    weeks_total: int = Field(default=6, ge=2, le=12)


class LearningModuleToggle(BaseModel):
    path_id: int
    week_number: int
    completed: bool


class InterviewQuestionRequest(BaseModel):
    target_role: str = Field(default="AI / Machine Learning Engineer")
    interview_type: str = Field(default="Technical")
    difficulty: str = Field(default="Intermediate")
    focus_topic: str = Field(default="")


class InterviewEvaluateRequest(BaseModel):
    target_role: str
    interview_type: str
    difficulty: str
    question: str
    answer: str = Field(..., min_length=10)


class AdmissionQueryRequest(BaseModel):
    question: str = Field(..., min_length=3)
    cgpa: Optional[float] = 8.2
    exam_score: Optional[str] = ""
    preferred_region: Optional[str] = "Any"
    budget_level: Optional[str] = "Flexible"
    target_degree: Optional[str] = "Postgraduate"


class AdmissionEligibilityRequest(BaseModel):
    cgpa: float = Field(default=8.2, ge=0.0, le=10.0)
    preferred_region: str = Field(default="All")
    degree_level: str = Field(default="All")
    exam_status: str = Field(default="")
