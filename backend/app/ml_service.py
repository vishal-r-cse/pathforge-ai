"""ML inference and explainability service for PathForge AI."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import joblib
import pandas as pd

from ml.train_models import FEATURE_COLUMNS, train_and_save

BASE_DIR = Path(__file__).resolve().parent.parent
MODELS_DIR = BASE_DIR / "models"

_placement_model = None
_performance_model = None
_model_metrics: dict[str, Any] = {}


def load_models() -> None:
    global _placement_model, _performance_model, _model_metrics
    cls_path = MODELS_DIR / "placement_model.joblib"
    reg_path = MODELS_DIR / "performance_model.joblib"
    metrics_path = MODELS_DIR / "model_metrics.json"

    if not (cls_path.exists() and reg_path.exists() and metrics_path.exists()):
        _model_metrics = train_and_save()

    _placement_model = joblib.load(cls_path)
    _performance_model = joblib.load(reg_path)
    with open(metrics_path, "r", encoding="utf-8") as f:
        _model_metrics = json.load(f)


def get_model_metrics() -> dict[str, Any]:
    if not _model_metrics:
        load_models()
    return _model_metrics


def predict_student_outcome(features: dict[str, Any]) -> dict[str, Any]:
    if _placement_model is None or _performance_model is None:
        load_models()

    row = {col: features.get(col) for col in FEATURE_COLUMNS}
    df = pd.DataFrame([row])

    prob = float(_placement_model.predict_proba(df)[0][1])
    placement_pct = round(prob * 100, 1)
    projected_score = round(float(_performance_model.predict(df)[0]), 1)

    if placement_pct >= 75:
        risk_tier = "Placement Ready"
    elif placement_pct >= 48:
        risk_tier = "Moderate — Upskill Recommended"
    else:
        risk_tier = "At Risk — Early Intervention"

    # Explainable factor drivers relative to cohort benchmarks
    drivers = []
    cgpa = float(row["cgpa"])
    att = float(row["attendance_pct"])
    coding = float(row["coding_hours_per_week"])
    projects = int(row["projects_completed"])
    internships = int(row["internships"])
    backlogs = int(row["active_backlogs"])
    apt = float(row["aptitude_score"])
    comm = float(row["communication_score"])

    drivers.append({
        "factor": "Academic CGPA",
        "value": f"{cgpa:.2f} / 10",
        "impact": "Positive" if cgpa >= 7.5 else "Needs Boost",
        "delta": round((cgpa - 7.5) * 8.5, 1),
    })
    drivers.append({
        "factor": "Practical Projects",
        "value": f"{projects} deployed",
        "impact": "Positive" if projects >= 3 else "Needs Boost",
        "delta": round((projects - 2.5) * 4.5, 1),
    })
    drivers.append({
        "factor": "Internship Exposure",
        "value": f"{internships} completed",
        "impact": "Positive" if internships >= 1 else "Needs Boost",
        "delta": round((internships - 0.8) * 9.0, 1),
    })
    drivers.append({
        "factor": "Weekly Coding Practice",
        "value": f"{coding:.1f} hrs/wk",
        "impact": "Positive" if coding >= 12 else "Needs Boost",
        "delta": round((coding - 11.0) * 1.1, 1),
    })
    drivers.append({
        "factor": "Aptitude & Problem Solving",
        "value": f"{apt:.0f}%",
        "impact": "Positive" if apt >= 70 else "Needs Boost",
        "delta": round((apt - 68.0) * 0.45, 1),
    })
    drivers.append({
        "factor": "Communication Readiness",
        "value": f"{comm:.0f}%",
        "impact": "Positive" if comm >= 70 else "Needs Boost",
        "delta": round((comm - 68.0) * 0.4, 1),
    })
    drivers.append({
        "factor": "Attendance Consistency",
        "value": f"{att:.0f}%",
        "impact": "Positive" if att >= 75 else "Needs Boost",
        "delta": round((att - 75.0) * 0.35, 1),
    })
    if backlogs > 0:
        drivers.append({
            "factor": "Active Backlogs",
            "value": f"{backlogs} pending",
            "impact": "Risk Factor",
            "delta": round(-14.0 * backlogs, 1),
        })

    recommendations = []
    if backlogs > 0:
        recommendations.append(f"Clear {backlogs} active backlog(s) first — backlogs heavily penalize placement eligibility.")
    if projects < 3:
        recommendations.append("Build and deploy at least 2 end-to-end portfolio projects with live demos and clean READMEs.")
    if internships == 0:
        recommendations.append("Target a 6–8 week summer internship, open-source fellowship, or research assistantship.")
    if coding < 12:
        recommendations.append("Increase structured coding practice to 12+ hrs/week (DSA + system implementation).")
    if apt < 72:
        recommendations.append("Schedule 3 timed quantitative & logical aptitude mock tests per week.")
    if comm < 72:
        recommendations.append("Run 2 AI mock behavioral interviews weekly using the STAR method.")
    if not recommendations:
        recommendations.append("Strong profile! Focus on company-specific mock interviews and advanced system design.")

    return {
        "placement_probability": placement_pct,
        "projected_score": projected_score,
        "risk_tier": risk_tier,
        "drivers": sorted(drivers, key=lambda d: abs(d["delta"]), reverse=True),
        "recommendations": recommendations,
    }
