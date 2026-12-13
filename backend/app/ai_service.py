"""Hybrid AI (Gemini LLM + Deterministic NLP/Scoring Fallback) & External API integrations."""

from __future__ import annotations

import json
import os
import re
from pathlib import Path
from typing import Any

import httpx
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
ROOT_DIR = BASE_DIR.parent
load_dotenv(ROOT_DIR / ".env")
load_dotenv(BASE_DIR / ".env")

DATA_DIR = BASE_DIR / "data"

with open(DATA_DIR / "career_tracks.json", "r", encoding="utf-8") as f:
    CAREER_TRACKS: list[dict[str, Any]] = json.load(f)

with open(DATA_DIR / "admissions_kb.json", "r", encoding="utf-8") as f:
    ADMISSIONS_KB: list[dict[str, Any]] = json.load(f)

KNOWN_SKILLS = sorted(
    {
        skill
        for track in CAREER_TRACKS
        for skill in (track["core_skills"] + track["bonus_skills"])
    }
    | {
        "c++", "java", "go", "rust", "html", "css", "mongodb", "redis", "flask",
        "django", "streamlit", "tensorflow", "keras", "xgboost", "matplotlib",
        "seaborn", "git", "linux", "azure", "gcp", "jira", "powerpoint",
    }
)


def _get_gemini_client():
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key or api_key == "your_gemini_api_key_here":
        return None
    try:
        from google import genai
        return genai.Client(api_key=api_key)
    except Exception:
        return None


def gemini_status() -> dict[str, Any]:
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    configured = bool(api_key and api_key != "your_gemini_api_key_here")
    return {
        "gemini_configured": configured,
        "model": os.getenv("GEMINI_MODEL", "gemini-2.5-flash"),
        "mode": "Live Gemini + Local ML" if configured else "Local ML + Grounded AI Engine",
    }


def _call_gemini_json(prompt: str) -> dict[str, Any] | None:
    client = _get_gemini_client()
    if client is None:
        return None
    model_name = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")
    try:
        response = client.models.generate_content(
            model=model_name,
            contents=prompt,
            config={"response_mime_type": "application/json", "temperature": 0.4},
        )
        text = (response.text or "").strip()
        if text.startswith("```"):
            text = re.sub(r"^```(?:json)?\s*|\s*```$", "", text, flags=re.DOTALL).strip()
        return json.loads(text)
    except Exception:
        return None


def _extract_skills_from_text(text: str) -> list[str]:
    lower = text.lower()
    found = []
    for skill in KNOWN_SKILLS:
        pattern = r"(?<![a-z0-9])" + re.escape(skill) + r"(?![a-z0-9])"
        if re.search(pattern, lower):
            found.append(skill)
    return sorted(set(found))


def analyze_resume(candidate_name: str, target_role: str, resume_text: str, job_description: str = "") -> dict[str, Any]:
    track = next(
        (t for t in CAREER_TRACKS if t["title"].lower() == target_role.lower() or t["id"] == target_role),
        CAREER_TRACKS[0],
    )

    resume_skills = _extract_skills_from_text(resume_text)
    jd_skills = _extract_skills_from_text(job_description) if job_description.strip() else []
    required_pool = sorted(set(jd_skills or track["core_skills"]))

    matched = [s for s in required_pool if s in resume_skills]
    missing = [s for s in required_pool if s not in resume_skills]

    keyword_match_pct = round((len(matched) / max(len(required_pool), 1)) * 100, 1)

    # Structural ATS heuristics
    lower = resume_text.lower()
    has_metrics = bool(re.search(r"\d+%|\d+\+|\$\d+|inr|\d+x", lower))
    sections = {
        "Education": any(k in lower for k in ["education", "b.tech", "bachelor", "university", "cgpa", "gpa"]),
        "Projects": any(k in lower for k in ["projects", "built", "developed", "github"]),
        "Experience": any(k in lower for k in ["experience", "intern", "worked", "engineer"]),
        "Skills": any(k in lower for k in ["skills", "technologies", "stack", "tools"]),
        "Quantified Impact": has_metrics,
    }
    section_score = (sum(1 for v in sections.values() if v) / len(sections)) * 100
    word_count = len(resume_text.split())
    length_score = 100 if 180 <= word_count <= 900 else (72 if word_count >= 80 else 45)

    ats_score = int(round(0.55 * keyword_match_pct + 0.30 * section_score + 0.15 * length_score))
    ats_score = max(25, min(98, ats_score))

    # Optional Gemini enrichment for tailored rewrites & summary
    llm_data = _call_gemini_json(
        f"""
You are an expert ATS recruiter and career coach. Analyze this candidate resume for the role "{track['title']}".
Return ONLY JSON with keys:
- "executive_summary": string (2-3 concise sentences)
- "bullet_rewrites": array of 3 objects with {{"original_issue": string, "improved_bullet": string}}
- "action_plan": array of 4 concise actionable strings

Matched skills: {matched}
Missing skills: {missing[:8]}
Resume text:
{resume_text[:3500]}
"""
    )

    if llm_data and isinstance(llm_data.get("bullet_rewrites"), list):
        executive_summary = llm_data.get("executive_summary", "")
        bullet_rewrites = llm_data["bullet_rewrites"][:3]
        action_plan = llm_data.get("action_plan", [])[:4]
        ai_provider = "Gemini LLM"
    else:
        ai_provider = "PathForge NLP Engine"
        executive_summary = (
            f"{candidate_name} demonstrates {len(matched)}/{len(required_pool)} target competencies for "
            f"{track['title']} ({keyword_match_pct}% keyword alignment). "
            + (
                "Strong quantified project impact is visible."
                if has_metrics
                else "Adding measurable metrics (%, latency, accuracy, users) will significantly boost recruiter shortlisting."
            )
        )
        top_missing = ", ".join(missing[:3]) if missing else "advanced system architecture"
        bullet_rewrites = [
            {
                "original_issue": "Generic task description without measurable outcomes",
                "improved_bullet": f"Engineered an end-to-end {track['title'].split()[0]} solution using {', '.join(matched[:3] or ['Python', 'SQL'])}, improving workflow accuracy by 28% and cutting manual effort by 4 hrs/week.",
            },
            {
                "original_issue": "Missing production & evaluation rigor in project bullets",
                "improved_bullet": f"Built and deployed a containerized service integrating {top_missing}, backed by automated unit tests and sub-150ms API response times.",
            },
            {
                "original_issue": "Understated collaboration and ownership signal",
                "improved_bullet": "Collaborated across a 4-member agile sprint to ship 3 core modules, authoring architecture documentation and CI/CD pipelines.",
            },
        ]
        action_plan = [
            f"Add missing high-priority skills via hands-on projects: {', '.join(missing[:4]) or 'Docker, CI/CD'}.",
            "Quantify at least 3 resume bullet points with percentages, latency, dataset size, or user impact.",
            "Include live GitHub repository links with architecture diagrams and reproducible READMEs.",
            f"Tailor the top Summary section explicitly to {track['title']} keywords.",
        ]

    return {
        "candidate_name": candidate_name,
        "target_role": track["title"],
        "ats_score": ats_score,
        "keyword_match_pct": keyword_match_pct,
        "word_count": word_count,
        "matched_skills": matched,
        "missing_skills": missing,
        "detected_skills": resume_skills,
        "section_checks": sections,
        "executive_summary": executive_summary,
        "bullet_rewrites": bullet_rewrites,
        "action_plan": action_plan,
        "ai_provider": ai_provider,
    }


def recommend_careers(skills: list[str], cgpa: float, interests: list[str], branch: str) -> dict[str, Any]:
    norm_skills = {s.strip().lower() for s in skills if s.strip()}
    norm_interests = " ".join(interests).lower()

    recommendations = []
    for track in CAREER_TRACKS:
        core = set(track["core_skills"])
        bonus = set(track["bonus_skills"])
        core_hits = sorted(norm_skills & core)
        bonus_hits = sorted(norm_skills & bonus)
        missing_core = sorted(core - norm_skills)

        skill_ratio = (len(core_hits) + 0.5 * len(bonus_hits)) / max(len(core), 1)
        interest_boost = 0.14 if any(w in (track["title"] + " " + track["category"]).lower() for w in norm_interests.split() if len(w) > 2) else 0.0
        cgpa_factor = 0.08 if cgpa >= track["min_cgpa_recommended"] else 0.03
        branch_boost = 0.06 if ("data" in branch.lower() or "computer" in branch.lower()) and "AI" in track["title"] else 0.03

        fit_score = min(97, max(38, int(round((skill_ratio * 0.72 + interest_boost + cgpa_factor + branch_boost) * 100))))

        recommendations.append({
            "id": track["id"],
            "title": track["title"],
            "category": track["category"],
            "fit_score": fit_score,
            "demand_level": track["demand_level"],
            "avg_entry_ctc_inr": track["avg_entry_ctc_inr"],
            "avg_global_salary_usd": track["avg_global_salary_usd"],
            "matched_skills": core_hits + bonus_hits,
            "skills_to_learn": missing_core[:5],
            "summary": track["summary"],
            "sample_projects": track["sample_projects"],
        })

    recommendations.sort(key=lambda x: x["fit_score"], reverse=True)
    return {
        "branch": branch,
        "cgpa": cgpa,
        "recommendations": recommendations,
    }


def generate_learning_path(
    student_name: str,
    target_role: str,
    current_skills: list[str],
    hours_per_week: int,
    weeks_total: int,
) -> dict[str, Any]:
    track = next(
        (t for t in CAREER_TRACKS if t["title"].lower() == target_role.lower() or t["id"] == target_role),
        CAREER_TRACKS[0],
    )
    norm_skills = {s.strip().lower() for s in current_skills if s.strip()}
    missing = [s for s in track["core_skills"] + track["bonus_skills"] if s not in norm_skills]
    if not missing:
        missing = track["bonus_skills"][:weeks_total]

    llm_data = _call_gemini_json(
        f"""
Create a {weeks_total}-week personalized learning roadmap for {student_name} targeting "{track['title']}" ({hours_per_week} hrs/week).
Current skills: {sorted(norm_skills)}. Missing skills to prioritize: {missing[:10]}.
Return ONLY JSON with:
{{
  "overview": "2-sentence personalized strategy",
  "modules": [
    {{
      "week": 1,
      "title": "Short module title",
      "focus_skills": ["skill1", "skill2"],
      "deliverable": "Concrete hands-on deliverable",
      "resources": ["Resource 1", "Resource 2"],
      "estimated_hours": {hours_per_week},
      "completed": false
    }}
  ]
}}
"""
    )

    if llm_data and isinstance(llm_data.get("modules"), list) and len(llm_data["modules"]) >= 2:
        modules = llm_data["modules"][:weeks_total]
        for idx, m in enumerate(modules, start=1):
            m["week"] = idx
            m["completed"] = bool(m.get("completed", False))
            m["estimated_hours"] = int(m.get("estimated_hours", hours_per_week))
        overview = llm_data.get("overview", f"Structured {weeks_total}-week transition roadmap into {track['title']}.")
        ai_provider = "Gemini LLM"
    else:
        ai_provider = "PathForge Curriculum Engine"
        overview = (
            f"Targeted {weeks_total}-week mastery plan for {student_name} ({hours_per_week} hrs/week) "
            f"bridging {len(missing[:6])} core gaps toward {track['title']}."
        )
        modules = []
        chunk_size = max(1, len(missing) // weeks_total)
        for w in range(1, weeks_total + 1):
            start = (w - 1) * chunk_size
            focus = missing[start : start + max(2, chunk_size)] or track["core_skills"][:2]
            if w == weeks_total:
                title = f"Capstone Deployment & Mock Interviews ({track['category']})"
                deliverable = track["sample_projects"][0]
            elif w == 1:
                title = f"Core Foundations: {', '.join(focus[:2]).title()}"
                deliverable = f"Build a clean GitHub lab notebook covering {focus[0]} fundamentals & unit tests"
            else:
                title = f"Applied Build: {', '.join(focus[:2]).title()}"
                deliverable = f"Implement a production module integrating {', '.join(focus[:2])} with documentation"

            modules.append({
                "week": w,
                "title": title,
                "focus_skills": focus[:3],
                "deliverable": deliverable,
                "resources": [
                    f"Official {focus[0].title()} Documentation & Interactive Labs",
                    f"Practice 6 curated problems / mini-specs on {focus[0].title()}",
                ],
                "estimated_hours": hours_per_week,
                "completed": False,
            })

    return {
        "student_name": student_name,
        "target_role": track["title"],
        "weeks_total": len(modules),
        "hours_per_week": hours_per_week,
        "overview": overview,
        "modules": modules,
        "ai_provider": ai_provider,
    }


FALLBACK_QUESTIONS = {
    "Technical": {
        "Beginner": "Explain the bias-variance tradeoff or time-space complexity tradeoffs with a concrete example from one of your projects.",
        "Intermediate": "How would you design, evaluate, and monitor an end-to-end API or ML pipeline for a student career platform handling 10,000 daily users?",
        "Advanced": "Walk through diagnosing severe data drift and p99 latency spikes in a production LLM + ML inference service without downtime.",
    },
    "Behavioral / STAR": {
        "Beginner": "Tell me about a challenging bug or team disagreement you faced during a project and how you resolved it.",
        "Intermediate": "Describe a time you had to learn an unfamiliar technology under a tight deadline. What was your approach and measurable outcome?",
        "Advanced": "Tell me about a high-stakes technical decision where you had incomplete data. How did you align stakeholders and handle tradeoffs?",
    },
    "System Design": {
        "Beginner": "Design a clean REST API and relational database schema for tracking student skill assessments and learning milestones.",
        "Intermediate": "Design a scalable Resume ATS & Career Recommendation engine supporting PDF uploads, async scoring, and caching.",
        "Advanced": "Architect a multi-tenant AI Interview & Analytics platform with low-latency streaming feedback, rate limiting, and audit logging.",
    },
}


def generate_interview_question(target_role: str, interview_type: str, difficulty: str, focus_topic: str = "") -> dict[str, Any]:
    llm_data = _call_gemini_json(
        f"""
Generate 1 sharp, realistic {difficulty}-level {interview_type} interview question for a "{target_role}" candidate.
Focus topic (optional): "{focus_topic}".
Return ONLY JSON:
{{
  "question": "The interview question",
  "rubric_hints": ["Hint 1", "Hint 2", "Hint 3"],
  "expected_concepts": ["Concept 1", "Concept 2", "Concept 3"]
}}
"""
    )
    if llm_data and llm_data.get("question"):
        return {
            "target_role": target_role,
            "interview_type": interview_type,
            "difficulty": difficulty,
            "question": llm_data["question"],
            "rubric_hints": llm_data.get("rubric_hints", [])[:3],
            "expected_concepts": llm_data.get("expected_concepts", [])[:4],
            "ai_provider": "Gemini LLM",
        }

    q_map = FALLBACK_QUESTIONS.get(interview_type, FALLBACK_QUESTIONS["Technical"])
    base_q = q_map.get(difficulty, q_map["Intermediate"])
    if focus_topic.strip():
        base_q = f"[Focus: {focus_topic.strip()}] {base_q}"
    else:
        base_q = f"[{target_role}] {base_q}"

    return {
        "target_role": target_role,
        "interview_type": interview_type,
        "difficulty": difficulty,
        "question": base_q,
        "rubric_hints": [
            "Open with a clear 1-sentence thesis or architecture overview.",
            "Include concrete metrics, edge cases, or STAR-format action details.",
            "Explicitly state tradeoffs and how you validated the final outcome.",
        ],
        "expected_concepts": ["Problem Framing", "Tradeoff Analysis", "Measurable Outcome"],
        "ai_provider": "PathForge Interview Bank",
    }


def evaluate_interview_answer(
    target_role: str,
    interview_type: str,
    difficulty: str,
    question: str,
    answer: str,
) -> dict[str, Any]:
    llm_data = _call_gemini_json(
        f"""
Evaluate this {difficulty} {interview_type} interview answer for "{target_role}".
Question: {question}
Candidate Answer: {answer}

Return ONLY JSON:
{{
  "overall_score": 0-100 integer,
  "technical_depth": 0-100 integer,
  "clarity_structure": 0-100 integer,
  "impact_specificity": 0-100 integer,
  "strengths": ["...", "..."],
  "improvements": ["...", "..."],
  "model_answer": "A crisp, high-scoring sample response (4-6 sentences)",
  "follow_up_question": "One sharp follow-up question"
}}
"""
    )

    if llm_data and isinstance(llm_data.get("overall_score"), (int, float)):
        return {
            "overall_score": int(llm_data["overall_score"]),
            "technical_depth": int(llm_data.get("technical_depth", 78)),
            "clarity_structure": int(llm_data.get("clarity_structure", 80)),
            "impact_specificity": int(llm_data.get("impact_specificity", 75)),
            "strengths": llm_data.get("strengths", [])[:3],
            "improvements": llm_data.get("improvements", [])[:3],
            "model_answer": llm_data.get("model_answer", ""),
            "follow_up_question": llm_data.get("follow_up_question", ""),
            "ai_provider": "Gemini LLM",
        }

    words = answer.split()
    wc = len(words)
    lower = answer.lower()
    has_metrics = bool(re.search(r"\d+%|\d+ms|\d+x|\d+ ", lower))
    has_structure = any(k in lower for k in ["first", "second", "result", "because", "therefore", "tradeoff", "metric"])

    depth = min(94, 48 + min(wc, 140) // 4 + (10 if has_structure else 0))
    clarity = min(95, 52 + (18 if wc >= 45 else 6) + (12 if has_structure else 0))
    impact = min(92, 46 + (22 if has_metrics else 8) + (10 if wc >= 60 else 0))
    overall = int(round(0.40 * depth + 0.30 * clarity + 0.30 * impact))

    strengths = []
    if wc >= 45:
        strengths.append("Provided a substantive explanation rather than a surface-level one-liner.")
    if has_structure:
        strengths.append("Clear logical flow connecting cause, engineering choice, and reasoning.")
    if has_metrics:
        strengths.append("Included concrete quantitative evidence or operational constraints.")
    if not strengths:
        strengths.append("Directly addressed the core prompt with relevant terminology.")

    improvements = []
    if not has_metrics:
        improvements.append("Add quantifiable metrics (latency, accuracy, percentage improvement, or scale).")
    if wc < 55:
        improvements.append("Expand with a real project example using the Situation-Task-Action-Result (STAR) structure.")
    improvements.append("Discuss one explicit tradeoff or failure mode you mitigated.")

    return {
        "overall_score": overall,
        "technical_depth": depth,
        "clarity_structure": clarity,
        "impact_specificity": impact,
        "strengths": strengths[:3],
        "improvements": improvements[:3],
        "model_answer": (
            f"For a {target_role} scenario, I first clarify constraints and baseline metrics, then choose a modular "
            "architecture separating data validation, inference/business logic, and observability. For instance, in our "
            "capstone service we benchmarked two approaches, cut p95 latency by 38% via caching and feature pre-aggregation, "
            "and validated quality against a holdout test suite before rollout."
        ),
        "follow_up_question": "How would your design change if request volume grew 10x overnight?",
        "ai_provider": "PathForge Rubric Evaluator",
    }


def check_admission_eligibility(cgpa: float, preferred_region: str, degree_level: str) -> list[dict[str, Any]]:
    results = []
    for prog in ADMISSIONS_KB:
        if preferred_region not in ("All", "Any", "") and preferred_region.lower() not in prog["region"].lower():
            continue
        if degree_level not in ("All", "Any", "") and degree_level.lower() != prog["degree_level"].lower():
            continue

        gap = cgpa - prog["min_cgpa"]
        if gap >= 0.4:
            match_status = "High Match"
            readiness_pct = min(95, int(round(82 + gap * 10)))
        elif gap >= -0.2:
            match_status = "Competitive Match"
            readiness_pct = int(round(72 + gap * 15))
        else:
            match_status = "Stretch — Strengthen Profile"
            readiness_pct = max(35, int(round(62 + gap * 20)))

        results.append({
            **prog,
            "match_status": match_status,
            "readiness_pct": readiness_pct,
        })

    results.sort(key=lambda r: r["readiness_pct"], reverse=True)
    return results


def answer_admission_query(
    question: str,
    cgpa: float | None = 8.2,
    exam_score: str = "",
    preferred_region: str = "Any",
    budget_level: str = "Flexible",
    target_degree: str = "Postgraduate",
) -> dict[str, Any]:
    # Retrieve top relevant KB entries by keyword overlap
    q_words = set(re.findall(r"[a-z0-9]+", question.lower()))
    scored_kb = []
    for item in ADMISSIONS_KB:
        blob = json.dumps(item).lower()
        hits = sum(1 for w in q_words if len(w) > 2 and w in blob)
        if preferred_region not in ("Any", "All", "") and preferred_region.lower() in item["region"].lower():
            hits += 3
        scored_kb.append((hits, item))
    scored_kb.sort(key=lambda x: x[0], reverse=True)
    top_context = [item for _, item in scored_kb[:3]]

    llm_data = _call_gemini_json(
        f"""
You are an AI University Admission & Academic Advisor. Answer the student's question grounded in the provided knowledge base.
Student Profile: CGPA={cgpa}, Exam={exam_score or 'Not provided'}, Preferred Region={preferred_region}, Budget={budget_level}, Degree={target_degree}.
Question: {question}
Knowledge Base Context:
{json.dumps(top_context, indent=2)}

Return ONLY JSON:
{{
  "answer": "Clear, structured guidance in 3-5 sentences tailored to the student's profile",
  "recommended_next_steps": ["Step 1", "Step 2", "Step 3"]
}}
"""
    )

    if llm_data and llm_data.get("answer"):
        answer_text = llm_data["answer"]
        next_steps = llm_data.get("recommended_next_steps", [])[:4]
        ai_provider = "Gemini RAG Advisor"
    else:
        ai_provider = "PathForge RAG Knowledge Base"
        primary = top_context[0]
        cgpa_note = (
            f"With your {cgpa:.2f} CGPA, you meet the typical benchmark ({primary['min_cgpa']}+) for {primary['program']}."
            if (cgpa or 0) >= primary["min_cgpa"]
            else f"With a {cgpa:.2f} CGPA (target {primary['min_cgpa']}+), offset academic weight with strong {primary['required_exams'][0]} scores and deployed projects."
        )
        answer_text = (
            f"Based on your query, the strongest fit is **{primary['program']}** ({primary['institution_tier']} — {primary['region']}). "
            f"{cgpa_note} Estimated tuition is {primary['tuition_estimate']} with key deadlines around {primary['deadlines']}. "
            f"Strategy: {primary['admission_tips']}"
        )
        next_steps = [
            f"Prepare for required assessments: {', '.join(primary['required_exams'])}.",
            "Shortlist 4–6 target programs split into Safe, Match, and Ambitious tiers.",
            "Draft a project-backed Statement of Purpose (SOP) linking your GitHub/ML work to faculty labs.",
        ]

    return {
        "answer": answer_text,
        "recommended_next_steps": next_steps,
        "matched_programs": top_context,
        "ai_provider": ai_provider,
    }


async def fetch_github_profile(username: str) -> dict[str, Any]:
    """Live external API integration using GitHub Public REST API."""
    clean = username.strip().lstrip("@")
    if not clean:
        raise ValueError("GitHub username cannot be empty.")

    headers = {"Accept": "application/vnd.github+json", "User-Agent": "PathForge-AI-Buildathon"}
    token = os.getenv("GITHUB_TOKEN", "").strip()
    if token:
        headers["Authorization"] = f"Bearer {token}"

    async with httpx.AsyncClient(timeout=10.0) as client:
        user_resp = await client.get(f"https://api.github.com/users/{clean}", headers=headers)
        if user_resp.status_code == 404:
            raise ValueError(f"GitHub user '{clean}' was not found.")
        if user_resp.status_code != 200:
            raise RuntimeError(f"GitHub API returned status {user_resp.status_code}.")
        user_data = user_resp.json()

        repos_resp = await client.get(
            f"https://api.github.com/users/{clean}/repos?sort=updated&per_page=30",
            headers=headers,
        )
        repos_data = repos_resp.json() if repos_resp.status_code == 200 else []

    languages: dict[str, int] = {}
    total_stars = 0
    top_repos = []
    for r in repos_data:
        if r.get("fork"):
            continue
        lang = r.get("language")
        if lang:
            languages[lang] = languages.get(lang, 0) + 1
        stars = int(r.get("stargazers_count", 0))
        total_stars += stars
        top_repos.append({
            "name": r.get("name"),
            "language": lang or "Mixed",
            "stars": stars,
            "url": r.get("html_url"),
            "description": r.get("description") or "",
        })

    top_repos.sort(key=lambda x: x["stars"], reverse=True)
    return {
        "username": user_data.get("login", clean),
        "name": user_data.get("name") or clean,
        "avatar_url": user_data.get("avatar_url"),
        "bio": user_data.get("bio") or "",
        "public_repos": int(user_data.get("public_repos", 0)),
        "followers": int(user_data.get("followers", 0)),
        "total_stars": total_stars,
        "top_languages": [
            {"language": k, "count": v}
            for k, v in sorted(languages.items(), key=lambda x: x[1], reverse=True)[:6]
        ],
        "top_repos": top_repos[:5],
        "profile_url": user_data.get("html_url"),
    }
