# PathForge AI — Education & Career Intelligence Platform

> **SVC Buildathon 2026 Submission — Problem Statement 01**  
> An end-to-end AI & Machine Learning platform unifying Student Performance & Placement Prediction, Smart Cohort Management, AI Resume & ATS Scoring, Career Recommendations, Personalized Learning Roadmaps, Mock Interview Evaluation, and RAG Admission Advisory.

---

## Key Capabilities

1. **Overview & Executive Analytics Dashboard**: Cohort readiness KPIs, department-wise placement readiness charts, ML Model Card, and feature importance visualizations.
2. **Student Performance & Placement Predictor (Real Scikit-Learn ML)**:
   - Trains a **GradientBoostingClassifier** (92.2% accuracy, 0.9824 ROC-AUC) for placement readiness and a **RandomForestRegressor** ($R^2 = 0.8843$) for projected academic index on a 2,500-student dataset.
   - Interactive "What-If" simulator with explainable feature drivers and live **GitHub Public API** portfolio verification.
3. **Smart Student Management**: Searchable, filterable SQLite-backed student directory with automated ML risk scoring and CSV export.
4. **AI Resume Analyzer & ATS Scorer**: Supports both **PDF upload** (`pypdf`) and raw text, computing ATS scores, keyword alignment, structural checks, and AI-rewritten bullet improvements.
5. **Career Recommendation Engine & Personalized Learning Path Generator**: Scores career track fit and builds interactive week-by-week roadmaps with SQLite-persisted milestone progress.
6. **AI Interview Preparation Studio**: Generates Technical, Behavioral (STAR), and System Design questions with multi-dimensional rubric scoring and benchmark answers.
7. **AI Admission & Academic Assistant**: Eligibility matcher and RAG-grounded Q&A advisor across Indian and global degree programs.

---

## Tech Stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, Recharts, Lucide Icons
- **Backend:** Python 3.12, FastAPI, Uvicorn, SQLite, Pydantic, `pypdf`, `httpx`
- **ML & AI:** Scikit-Learn (`GradientBoostingClassifier`, `RandomForestRegressor`), Pandas, NumPy, Joblib, Google Gemini API (`google-genai` with deterministic grounded fallback)

---

## Quick Start (Local Development)

### 1. Environment Variables

Copy `.env.example` to `.env` in the repository root and optionally add your `GEMINI_API_KEY`:

```bash
cp .env.example .env
```

> **Note:** Even without `GEMINI_API_KEY`, PathForge AI runs 100% locally using its trained Scikit-Learn models, NLP ATS scorer, and RAG knowledge base. Adding a Gemini key enables live generative LLM enrichment.

### 2. Backend Setup (FastAPI + ML Pipeline)

```bash
cd backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS/Linux:
# source .venv/bin/activate

pip install -r requirements.txt
python ml/train_models.py
uvicorn app.main:app --reload --port 8000
```

The API will be available at `http://localhost:8000` (interactive docs at `http://localhost:8000/docs`).

### 3. Frontend Setup (React + Vite)

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## Running Verification Tests

```bash
cd backend
.venv\Scripts\python tests/test_api.py
```

---

## Repository Structure

```text
svc-buildathon-2026/
├── .env.example              # Safe environment variable template
├── .gitignore
├── README.md
├── backend/
│   ├── app/
│   │   ├── main.py           # FastAPI routes & lifecycle
│   │   ├── database.py       # SQLite schema & cohort seeding
│   │   ├── ml_service.py     # ML inference & explainable drivers
│   │   ├── ai_service.py     # Gemini LLM + NLP/RAG & GitHub API
│   │   └── schemas.py        # Pydantic models
│   ├── data/
│   │   ├── student_career_dataset.csv
│   │   ├── career_tracks.json
│   │   └── admissions_kb.json
│   ├── ml/
│   │   └── train_models.py   # Dataset generator & model trainer
│   ├── models/               # Saved .joblib artifacts & metrics JSON
│   ├── tests/
│   │   └── test_api.py       # End-to-end API test suite
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── api/client.ts
│   │   ├── components/
│   │   └── App.tsx
│   └── package.json
├── docs/                     # Submission DOCX & PDF documentation
└── screenshots/              # Application UI screenshots
```
