import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileSearch,
  FileUp,
  Sparkles,
  Wand2,
  XCircle,
} from 'lucide-react';
import { api } from '../api/client';

const SAMPLE_RESUME = `AARAV SHARMA
B.Tech Computer Science (CGPA: 8.75/10) | github.com/aarav-dev

SKILLS
Python, Scikit-Learn, Pandas, NumPy, SQL, FastAPI, React, Docker, Git, NLP

EXPERIENCE
Machine Learning Intern — FinTech Analytics Lab (May 2025 – Jul 2025)
- Built a credit-risk classification pipeline in Python and Scikit-Learn achieving 89% F1-score on 15,000 records.
- Designed REST endpoints in FastAPI serving real-time model predictions under 120ms latency.

PROJECTS
Smart Campus Assistant | Python, NLP, SQLite, React
- Developed an academic Q&A chatbot indexing 200+ course syllabi documents, reducing advisor query volume by 35%.
- Containerized backend services using Docker and wrote automated pytest regression checks.`;

const ROLES = [
  'AI / Machine Learning Engineer',
  'Full-Stack Software Engineer',
  'Data Scientist & Analytics Engineer',
  'Cloud & DevOps / MLOps Engineer',
  'Associate Product Manager (AI & SaaS)',
  'Application & Cloud Security Engineer',
];

export function ResumeAnalyzerTab() {
  const [candidateName, setCandidateName] = useState('Aarav Sharma');
  const [targetRole, setTargetRole] = useState(ROLES[0]);
  const [resumeText, setResumeText] = useState(SAMPLE_RESUME);
  const [jobDescription, setJobDescription] = useState('');
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<any>(null);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      let res;
      if (pdfFile) {
        const fd = new FormData();
        fd.append('file', pdfFile);
        fd.append('candidate_name', candidateName);
        fd.append('target_role', targetRole);
        fd.append('job_description', jobDescription);
        res = await api.analyzeResumePdf(fd);
      } else {
        res = await api.analyzeResumeText({
          candidate_name: candidateName,
          target_role: targetRole,
          resume_text: resumeText,
          job_description: jobDescription,
        });
      }
      setResult(res);
    } catch (err: any) {
      setError(err.message || 'Analysis failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
      {/* Input Panel */}
      <form
        onSubmit={handleAnalyze}
        className="xl:col-span-5 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4"
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-slate-900 flex items-center gap-2">
              <FileSearch className="w-4 h-4 text-emerald-600" />
              AI Resume Analyzer & ATS Scorer
            </h3>
            <p className="text-xs text-slate-500">Upload PDF or paste resume text for instant skill-gap & ATS audit</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setPdfFile(null);
              setResumeText(SAMPLE_RESUME);
            }}
            className="text-xs font-semibold text-indigo-600 hover:underline"
          >
            Load Sample
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-medium text-slate-600">Candidate Name</label>
            <input
              value={candidateName}
              onChange={(e) => setCandidateName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-600">Target Role</label>
            <select
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white"
            >
              {ROLES.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="text-xs font-medium text-slate-600 flex items-center justify-between">
            <span>Upload PDF Resume (Optional)</span>
            {pdfFile && (
              <button
                type="button"
                onClick={() => setPdfFile(null)}
                className="text-rose-600 hover:underline text-[11px]"
              >
                Clear PDF
              </button>
            )}
          </label>
          <label className="mt-1 flex items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-200 hover:border-indigo-400 bg-slate-50/70 px-4 py-3 cursor-pointer transition">
            <FileUp className="w-4 h-4 text-indigo-600" />
            <span className="text-xs font-medium text-slate-700">
              {pdfFile ? `Selected: ${pdfFile.name}` : 'Click to attach a PDF resume'}
            </span>
            <input
              type="file"
              accept=".pdf"
              className="hidden"
              onChange={(e) => setPdfFile(e.target.files?.[0] || null)}
            />
          </label>
        </div>

        {!pdfFile && (
          <div>
            <label className="text-xs font-medium text-slate-600">Or Paste Resume Content</label>
            <textarea
              rows={8}
              value={resumeText}
              onChange={(e) => setResumeText(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs leading-relaxed font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        )}

        <div>
          <label className="text-xs font-medium text-slate-600">Custom Job Description (Optional)</label>
          <textarea
            rows={3}
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            placeholder="Paste target JD keywords (e.g., PyTorch, Kubernetes, RAG, FastAPI)..."
            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 text-rose-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" /> {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition flex items-center justify-center gap-2 disabled:opacity-60"
        >
          <Wand2 className="w-4 h-4" />
          {loading ? 'Running ATS & AI Audit...' : 'Analyze Resume & Generate Rewrites'}
        </button>
      </form>

      {/* Results Panel */}
      <div className="xl:col-span-7 space-y-5">
        {!result ? (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-10 text-center shadow-sm">
            <FileSearch className="w-10 h-10 text-indigo-400 mx-auto mb-3" />
            <h4 className="font-semibold text-slate-900">Ready for ATS & Skill-Gap Analysis</h4>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
              Click <strong>Analyze Resume & Generate Rewrites</strong> to evaluate keyword alignment, structural checks,
              and receive AI-upgraded bullet points.
            </p>
          </div>
        ) : (
          <>
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600">
                    {result.ai_provider}
                  </span>
                  <h4 className="text-lg font-bold text-slate-900">
                    {result.candidate_name} · {result.target_role}
                  </h4>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-center px-4 py-2 rounded-xl bg-indigo-50 border border-indigo-100">
                    <p className="text-[11px] text-indigo-600 font-medium">ATS Score</p>
                    <p className="text-2xl font-extrabold text-indigo-900">{result.ats_score}/100</p>
                  </div>
                  <div className="text-center px-4 py-2 rounded-xl bg-emerald-50 border border-emerald-100">
                    <p className="text-[11px] text-emerald-600 font-medium">Keyword Match</p>
                    <p className="text-2xl font-extrabold text-emerald-900">{result.keyword_match_pct}%</p>
                  </div>
                </div>
              </div>

              <p className="text-sm text-slate-700 leading-relaxed bg-slate-50 rounded-xl p-3.5 border border-slate-200/70">
                {result.executive_summary}
              </p>

              {/* Section Checks */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 mt-4">
                {Object.entries(result.section_checks).map(([section, ok]) => (
                  <div
                    key={section}
                    className={`flex items-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-medium border ${
                      ok
                        ? 'bg-emerald-50/70 border-emerald-200 text-emerald-800'
                        : 'bg-rose-50/70 border-rose-200 text-rose-800'
                    }`}
                  >
                    {ok ? <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> : <XCircle className="w-3.5 h-3.5 shrink-0" />}
                    <span className="truncate">{section}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Matched vs Missing Skills */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
                <p className="text-xs font-semibold uppercase text-emerald-700 mb-2.5">
                  Matched Role Skills ({result.matched_skills.length})
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {result.matched_skills.map((s: string) => (
                    <span key={s} className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-medium">
                      ✓ {s}
                    </span>
                  ))}
                </div>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
                <p className="text-xs font-semibold uppercase text-rose-700 mb-2.5">
                  Missing Priority Skills ({result.missing_skills.length})
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {result.missing_skills.length === 0 ? (
                    <span className="text-xs text-slate-500">All core role keywords matched!</span>
                  ) : (
                    result.missing_skills.map((s: string) => (
                      <span key={s} className="px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 text-xs font-medium">
                        + {s}
                      </span>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* AI Bullet Rewrites */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-3">
              <h4 className="font-semibold text-slate-900 flex items-center gap-2 text-sm">
                <Sparkles className="w-4 h-4 text-violet-600" />
                AI-Enhanced Bullet Rewrites & Action Plan
              </h4>
              <div className="space-y-2.5">
                {result.bullet_rewrites.map((b: any, idx: number) => (
                  <div key={idx} className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                    <p className="text-[11px] font-semibold text-rose-600">Gap: {b.original_issue}</p>
                    <p className="text-xs text-slate-800 mt-1 font-medium">→ {b.improved_bullet}</p>
                  </div>
                ))}
              </div>
              <div className="pt-2 border-t border-slate-100">
                <p className="text-xs font-semibold text-slate-700 mb-1.5">Recommended Next Steps</p>
                <ul className="list-disc pl-4 space-y-1 text-xs text-slate-600">
                  {result.action_plan.map((step: string, idx: number) => (
                    <li key={idx}>{step}</li>
                  ))}
                </ul>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
