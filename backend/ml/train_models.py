"""
PathForge AI — Synthetic Academic & Career Dataset Generator + ML Training Pipeline.

Generates a 2,500-record structured student dataset (`backend/data/student_career_dataset.csv`),
trains two scikit-learn pipelines:
  1. Placement Readiness Classifier (GradientBoostingClassifier)
  2. Academic Performance / Final Score Regressor (RandomForestRegressor)
and persists model artifacts + evaluation metrics to `backend/models/`.
"""

from __future__ import annotations

import json
from pathlib import Path
from datetime import datetime, timezone

import joblib
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import GradientBoostingClassifier, RandomForestRegressor
from sklearn.metrics import (
    accuracy_score,
    f1_score,
    mean_absolute_error,
    precision_score,
    r2_score,
    recall_score,
    roc_auc_score,
    root_mean_squared_error,
)
from sklearn.model_selection import StratifiedKFold, cross_val_score, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "data"
MODELS_DIR = BASE_DIR / "models"

NUMERIC_FEATURES = [
    "cgpa",
    "attendance_pct",
    "coding_hours_per_week",
    "projects_completed",
    "internships",
    "hackathons_participated",
    "aptitude_score",
    "communication_score",
    "active_backlogs",
    "certifications",
]

CATEGORICAL_FEATURES = ["branch", "degree"]
FEATURE_COLUMNS = CATEGORICAL_FEATURES + NUMERIC_FEATURES


def generate_dataset(n_samples: int = 2500, seed: int = 42) -> pd.DataFrame:
    """Create a realistic, reproducible student academic & placement dataset."""
    rng = np.random.default_rng(seed)

    branches = rng.choice(
        [
            "Computer Science",
            "Data Science & AI",
            "Information Technology",
            "Electronics & Comm",
            "Mechanical",
        ],
        size=n_samples,
        p=[0.32, 0.22, 0.20, 0.16, 0.10],
    )
    degrees = rng.choice(["B.Tech", "M.Tech", "BCA/MCA"], size=n_samples, p=[0.70, 0.16, 0.14])

    # Latent academic diligence & technical drive factor
    diligence = rng.normal(0.0, 1.0, size=n_samples)
    tech_drive = rng.normal(0.0, 1.0, size=n_samples)

    cgpa = np.clip(7.55 + 0.85 * diligence + rng.normal(0, 0.55, n_samples), 4.8, 9.95)
    attendance_pct = np.clip(78 + 9.5 * diligence + rng.normal(0, 6.5, n_samples), 46, 100)
    coding_hours = np.clip(11.5 + 5.2 * tech_drive + 1.4 * diligence + rng.normal(0, 3.8, n_samples), 0, 35)
    projects = np.clip(np.round(2.8 + 1.5 * tech_drive + 0.6 * diligence + rng.normal(0, 1.1, n_samples)), 0, 12).astype(int)
    internships = np.clip(np.round(0.85 + 0.55 * tech_drive + 0.35 * diligence + rng.normal(0, 0.6, n_samples)), 0, 4).astype(int)
    hackathons = np.clip(np.round(1.6 + 1.2 * tech_drive + rng.normal(0, 1.0, n_samples)), 0, 10).astype(int)
    aptitude = np.clip(66 + 8.5 * diligence + 4.5 * tech_drive + rng.normal(0, 8.0, n_samples), 32, 99)
    communication = np.clip(65 + 5.0 * diligence + rng.normal(0, 10.5, n_samples), 30, 99)
    backlogs = np.clip(np.round(np.maximum(0, 0.7 - 0.9 * diligence + rng.normal(0, 0.75, n_samples))), 0, 5).astype(int)
    certifications = np.clip(np.round(1.9 + 0.9 * tech_drive + 0.4 * diligence + rng.normal(0, 0.9, n_samples)), 0, 8).astype(int)

    branch_boost = np.select(
        [
            branches == "Computer Science",
            branches == "Data Science & AI",
            branches == "Information Technology",
            branches == "Electronics & Comm",
        ],
        [0.35, 0.40, 0.25, 0.05],
        default=-0.20,
    )

    # Nonlinear placement readiness score
    latent_placement = (
        1.15 * (cgpa - 7.0)
        + 0.035 * (attendance_pct - 75.0)
        + 0.08 * (coding_hours - 10.0)
        + 0.32 * (projects - 2.5)
        + 0.75 * internships
        + 0.18 * hackathons
        + 0.045 * (aptitude - 65.0)
        + 0.038 * (communication - 65.0)
        + 0.14 * certifications
        - 1.05 * backlogs
        + branch_boost
        + rng.normal(0, 0.85, n_samples)
    )
    placement_prob = 1.0 / (1.0 + np.exp(-latent_placement))
    placement_ready = (placement_prob >= 0.50).astype(int)

    # Continuous projected academic & technical performance index (0-100)
    final_exam_score = np.clip(
        42.0
        + 4.1 * (cgpa - 4.5)
        + 0.19 * (attendance_pct - 50.0)
        + 0.16 * (aptitude - 40.0)
        + 0.35 * projects
        + 0.22 * coding_hours
        - 2.6 * backlogs
        + rng.normal(0, 3.2, n_samples),
        38.0,
        98.5,
    )

    df = pd.DataFrame(
        {
            "student_id": [f"STU-{1001 + i}" for i in range(n_samples)],
            "branch": branches,
            "degree": degrees,
            "cgpa": np.round(cgpa, 2),
            "attendance_pct": np.round(attendance_pct, 1),
            "coding_hours_per_week": np.round(coding_hours, 1),
            "projects_completed": projects,
            "internships": internships,
            "hackathons_participated": hackathons,
            "aptitude_score": np.round(aptitude, 1),
            "communication_score": np.round(communication, 1),
            "active_backlogs": backlogs,
            "certifications": certifications,
            "placement_ready": placement_ready,
            "final_exam_score": np.round(final_exam_score, 1),
        }
    )
    return df


def build_preprocessor() -> ColumnTransformer:
    return ColumnTransformer(
        transformers=[
            ("cat", OneHotEncoder(handle_unknown="ignore"), CATEGORICAL_FEATURES),
            ("num", StandardScaler(), NUMERIC_FEATURES),
        ]
    )


def train_and_save() -> dict:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    MODELS_DIR.mkdir(parents=True, exist_ok=True)

    df = generate_dataset(n_samples=2500, seed=42)
    dataset_path = DATA_DIR / "student_career_dataset.csv"
    df.to_csv(dataset_path, index=False)

    X = df[FEATURE_COLUMNS]
    y_cls = df["placement_ready"]
    y_reg = df["final_exam_score"]

    X_train, X_test, y_cls_train, y_cls_test, y_reg_train, y_reg_test = train_test_split(
        X, y_cls, y_reg, test_size=0.20, random_state=42, stratify=y_cls
    )

    cls_pipeline = Pipeline(
        steps=[
            ("preprocessor", build_preprocessor()),
            (
                "classifier",
                GradientBoostingClassifier(
                    n_estimators=180,
                    learning_rate=0.06,
                    max_depth=4,
                    subsample=0.9,
                    random_state=42,
                ),
            ),
        ]
    )
    cls_pipeline.fit(X_train, y_cls_train)

    cls_preds = cls_pipeline.predict(X_test)
    cls_probs = cls_pipeline.predict_proba(X_test)[:, 1]

    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    cv_auc = cross_val_score(cls_pipeline, X, y_cls, cv=cv, scoring="roc_auc")

    reg_pipeline = Pipeline(
        steps=[
            ("preprocessor", build_preprocessor()),
            (
                "regressor",
                RandomForestRegressor(
                    n_estimators=160,
                    max_depth=11,
                    min_samples_leaf=3,
                    random_state=42,
                    n_jobs=-1,
                ),
            ),
        ]
    )
    reg_pipeline.fit(X_train, y_reg_train)
    reg_preds = reg_pipeline.predict(X_test)

    # Extract readable feature importances aggregated back to base feature names
    ohe = cls_pipeline.named_steps["preprocessor"].named_transformers_["cat"]
    encoded_names = list(ohe.get_feature_names_out(CATEGORICAL_FEATURES)) + NUMERIC_FEATURES
    raw_importances = cls_pipeline.named_steps["classifier"].feature_importances_

    grouped_importance: dict[str, float] = {}
    for name, val in zip(encoded_names, raw_importances):
        base_name = name.split("_")[0] if name.startswith(("branch_", "degree_")) else name
        grouped_importance[base_name] = grouped_importance.get(base_name, 0.0) + float(val)

    sorted_importance = [
        {"feature": k, "importance": round(v * 100, 2)}
        for k, v in sorted(grouped_importance.items(), key=lambda x: x[1], reverse=True)
    ]

    metrics = {
        "trained_at": datetime.now(timezone.utc).isoformat(),
        "dataset": {
            "path": "backend/data/student_career_dataset.csv",
            "rows": int(len(df)),
            "train_rows": int(len(X_train)),
            "test_rows": int(len(X_test)),
            "features_count": len(FEATURE_COLUMNS),
            "placement_ready_rate_pct": round(float(df["placement_ready"].mean() * 100), 2),
            "avg_cgpa": round(float(df["cgpa"].mean()), 2),
            "avg_final_score": round(float(df["final_exam_score"].mean()), 2),
        },
        "placement_classifier": {
            "algorithm": "GradientBoostingClassifier (Scikit-Learn)",
            "accuracy": round(float(accuracy_score(y_cls_test, cls_preds)), 4),
            "precision": round(float(precision_score(y_cls_test, cls_preds)), 4),
            "recall": round(float(recall_score(y_cls_test, cls_preds)), 4),
            "f1_score": round(float(f1_score(y_cls_test, cls_preds)), 4),
            "roc_auc": round(float(roc_auc_score(y_cls_test, cls_probs)), 4),
            "cv_5fold_roc_auc_mean": round(float(cv_auc.mean()), 4),
            "cv_5fold_roc_auc_std": round(float(cv_auc.std()), 4),
            "feature_importances_pct": sorted_importance,
        },
        "performance_regressor": {
            "algorithm": "RandomForestRegressor (Scikit-Learn)",
            "r2_score": round(float(r2_score(y_reg_test, reg_preds)), 4),
            "mae": round(float(mean_absolute_error(y_reg_test, reg_preds)), 4),
            "rmse": round(float(root_mean_squared_error(y_reg_test, reg_preds)), 4),
        },
    }

    joblib.dump(cls_pipeline, MODELS_DIR / "placement_model.joblib")
    joblib.dump(reg_pipeline, MODELS_DIR / "performance_model.joblib")
    with open(MODELS_DIR / "model_metrics.json", "w", encoding="utf-8") as f:
        json.dump(metrics, f, indent=2)

    print("Trained PathForge AI models successfully.")
    print(json.dumps(metrics, indent=2))
    return metrics


if __name__ == "__main__":
    train_and_save()
