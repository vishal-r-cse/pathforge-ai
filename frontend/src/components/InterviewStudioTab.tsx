import { useEffect, useState } from 'react';
import { Award, HelpCircle, MessageSquare, Send, Sparkles } from 'lucide-react';
import { api } from '../api/client';

const ROLES = [
  'AI / Machine Learning Engineer',
  'Full-Stack Software Engineer',
  'Data Scientist & Analytics Engineer',
  'Cloud & DevOps / MLOps Engineer',
  'Associate Product Manager (AI & SaaS)',
];

export function InterviewStudioTab() {
  const [targetRole, setTargetRole] = useState(ROLES[0]);
  const [interviewType, setInterviewType] = useState('Technical');
  const [difficulty, setDifficulty] = useState('Intermediate');
  const [focusTopic, setFocusTopic] = useState('');

  const [promptData, setPromptData] = useState<any>(null);
  const [answer, setAnswer] = useState('');
  const [evaluation, setEvaluation] = useState<any>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [loadingQ, setLoadingQ] = useState(false);
  const [loadingEval, setLoadingEval] = useState(false);

  const loadHistory = async () => {
    const h = await api.interviewHistory();
    setHistory(h);
  };

  const handleGenerateQuestion = async () => {
    setLoadingQ(true);
    setEvaluation(null);
    try {
      const q = await api.generateInterviewQuestion({
        target_role: targetRole,
        interview_type: interviewType,
        difficulty,
        focus_topic: focusTopic,
      });
      setPromptData(q);
      setAnswer('');
    } finally {
      setLoadingQ(false);
    }
  };

  useEffect(() => {
    handleGenerateQuestion();
    loadHistory();
  }, []);

  const handleEvaluate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promptData || answer.trim().length < 10) return;
    setLoadingEval(true);
    try {
      const res = await api.evaluateInterviewAnswer({
        target_role: targetRole,
        interview_type: interviewType,
        difficulty,
        question: promptData.question,
        answer,
      });
      setEvaluation(res);
      loadHistory();
    } finally {
      setLoadingEval(false);
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
      {/* Studio Workspace */}
      <div className="xl:col-span-8 space-y-5">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="font-semibold text-slate-900 flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-sky-600" />
                AI Interview Preparation Studio
              </h3>
              <p className="text-xs text-slate-500">
                Practice role-specific technical, STAR behavioral, and system design interviews with instant rubric feedback
              </p>
            </div>
            <button
              onClick={handleGenerateQuestion}
              disabled={loadingQ}
              className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition"
            >
              {loadingQ ? 'Generating...' : 'New Question'}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 mb-5">
            <select
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs bg-white"
            >
              {ROLES.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
            <select
              value={interviewType}
              onChange={(e) => setInterviewType(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs bg-white"
            >
              <option>Technical</option>
              <option>Behavioral / STAR</option>
              <option>System Design</option>
            </select>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs bg-white"
            >
              <option>Beginner</option>
              <option>Intermediate</option>
              <option>Advanced</option>
            </select>
            <input
              value={focusTopic}
              onChange={(e) => setFocusTopic(e.target.value)}
              placeholder="Topic (e.g. RAG, Caching)"
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
          </div>

          {promptData && (
            <div className="p-4 rounded-2xl bg-slate-900 text-white space-y-3 mb-4">
              <div className="flex items-center justify-between text-[11px] text-indigo-300 font-semibold uppercase">
                <span>{promptData.interview_type} · {promptData.difficulty}</span>
                <span>{promptData.ai_provider}</span>
              </div>
              <p className="text-base font-semibold leading-relaxed">{promptData.question}</p>
              <div className="pt-2 border-t border-white/10">
                <p className="text-[11px] text-slate-300 font-semibold flex items-center gap-1 mb-1">
                  <HelpCircle className="w-3.5 h-3.5 text-indigo-300" /> Evaluation Rubric Hints:
                </p>
                <ul className="list-disc pl-4 text-xs text-slate-300 space-y-0.5">
                  {promptData.rubric_hints?.map((h: string, i: number) => (
                    <li key={i}>{h}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          <form onSubmit={handleEvaluate} className="space-y-3">
            <textarea
              rows={6}
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="Write your structured response here (include architecture steps, metrics, tradeoffs, or STAR details)..."
              className="w-full rounded-xl border border-slate-200 p-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() =>
                  setAnswer(
                    'First, I frame the baseline metrics and latency SLOs. In our capstone pipeline, we separated feature extraction from FastAPI inference, added Redis caching for repeated queries, and evaluated precision/recall on a stratified holdout set. This reduced p95 latency by 38% while keeping ROC-AUC above 0.91. A key tradeoff was memory overhead vs response speed.'
                  )
                }
                className="text-xs font-semibold text-indigo-600 hover:underline"
              >
                Insert Sample Answer
              </button>
              <button
                type="submit"
                disabled={loadingEval || answer.trim().length < 10}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                {loadingEval ? 'Evaluating Answer...' : 'Submit for AI Scoring'}
              </button>
            </div>
          </form>
        </div>

        {/* Evaluation Feedback */}
        {evaluation && (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h4 className="font-semibold text-slate-900 flex items-center gap-2">
                <Award className="w-4 h-4 text-emerald-600" />
                AI Interview Evaluation ({evaluation.ai_provider})
              </h4>
              <span className="px-3.5 py-1.5 rounded-full bg-indigo-600 text-white text-sm font-bold">
                Overall: {evaluation.overall_score} / 100
              </span>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                <p className="text-[11px] text-slate-500">Technical Depth</p>
                <p className="text-xl font-bold text-slate-900">{evaluation.technical_depth}%</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                <p className="text-[11px] text-slate-500">Clarity & Structure</p>
                <p className="text-xl font-bold text-slate-900">{evaluation.clarity_structure}%</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                <p className="text-[11px] text-slate-500">Impact & Metrics</p>
                <p className="text-xl font-bold text-slate-900">{evaluation.impact_specificity}%</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200">
                <p className="font-semibold text-emerald-900 mb-1.5">Strengths Observed</p>
                <ul className="list-disc pl-4 space-y-1 text-emerald-900/90">
                  {evaluation.strengths?.map((s: string, i: number) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </div>
              <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200">
                <p className="font-semibold text-amber-900 mb-1.5">Targeted Improvements</p>
                <ul className="list-disc pl-4 space-y-1 text-amber-900/90">
                  {evaluation.improvements?.map((s: string, i: number) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-indigo-50/60 border border-indigo-200 space-y-2">
              <p className="text-xs font-semibold text-indigo-900 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" /> High-Scoring Benchmark Response
              </p>
              <p className="text-xs text-slate-700 leading-relaxed">{evaluation.model_answer}</p>
              <p className="text-xs text-indigo-800 pt-1">
                <strong>Next Follow-Up:</strong> {evaluation.follow_up_question}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Session History */}
      <div className="xl:col-span-4 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm h-fit">
        <h4 className="font-semibold text-slate-900 text-sm mb-3">Recent Practice History</h4>
        {history.length === 0 ? (
          <p className="text-xs text-slate-500">Complete a mock question to log scores and track growth.</p>
        ) : (
          <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
            {history.map((h) => (
              <div key={h.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-semibold text-slate-800">{h.interview_type}</span>
                  <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 font-bold">
                    {h.overall_score}/100
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 mb-1">{h.target_role} · {h.difficulty}</p>
                <p className="text-xs text-slate-700 line-clamp-2">{h.question}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
