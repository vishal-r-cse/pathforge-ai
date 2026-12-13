import { useEffect, useState } from 'react';
import { Bot, GraduationCap, MapPin, Send, Sparkles } from 'lucide-react';
import { api } from '../api/client';

export function AdmissionAdvisorTab() {
  const [cgpa, setCgpa] = useState(8.3);
  const [region, setRegion] = useState('All');
  const [degreeLevel, setDegreeLevel] = useState('All');
  const [matches, setMatches] = useState<any[]>([]);

  const [question, setQuestion] = useState('Which AI Master’s programs in India or Germany fit an 8.3 CGPA with low tuition?');
  const [examScore, setExamScore] = useState('GATE CS prep / IELTS 7.5');
  const [answer, setAnswer] = useState<any>(null);
  const [asking, setAsking] = useState(false);

  const checkEligibility = async () => {
    const res = await api.admissionsEligibility({
      cgpa,
      preferred_region: region,
      degree_level: degreeLevel,
    });
    setMatches(res);
  };

  useEffect(() => {
    checkEligibility();
  }, [cgpa, region, degreeLevel]);

  const handleAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim()) return;
    setAsking(true);
    try {
      const res = await api.admissionsAsk({
        question,
        cgpa,
        exam_score: examScore,
        preferred_region: region === 'All' ? 'Any' : region,
        target_degree: degreeLevel === 'All' ? 'Postgraduate' : degreeLevel,
      });
      setAnswer(res);
    } finally {
      setAsking(false);
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
      {/* AI Admission Copilot Chat */}
      <div className="xl:col-span-5 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4 h-fit">
        <div>
          <h3 className="font-semibold text-slate-900 flex items-center gap-2">
            <Bot className="w-4 h-4 text-indigo-600" />
            AI Admission & Academic Assistant
          </h3>
          <p className="text-xs text-slate-500">
            RAG-grounded university & career pathway advisor tailored to your CGPA, exam profile, and budget
          </p>
        </div>

        <form onSubmit={handleAsk} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-slate-600">Your CGPA ({cgpa})</label>
              <input
                type="range"
                min={5.5}
                max={10}
                step={0.1}
                value={cgpa}
                onChange={(e) => setCgpa(Number(e.target.value))}
                className="mt-2 w-full accent-indigo-600"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600">Exam / Test Score</label>
              <input
                value={examScore}
                onChange={(e) => setExamScore(e.target.value)}
                placeholder="e.g. GATE 690 / GRE 318"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-slate-600">Ask Admission Question</label>
            <textarea
              rows={3}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 p-3 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <button
            type="submit"
            disabled={asking}
            className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition flex items-center justify-center gap-2"
          >
            <Send className="w-3.5 h-3.5" />
            {asking ? 'Consulting Knowledge Base...' : 'Ask AI Admission Copilot'}
          </button>
        </form>

        {answer && (
          <div className="p-4 rounded-2xl bg-indigo-50/70 border border-indigo-200 space-y-3">
            <div className="flex items-center justify-between text-[11px] font-semibold text-indigo-700 uppercase">
              <span className="flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" /> Grounded Recommendation
              </span>
              <span>{answer.ai_provider}</span>
            </div>
            <p className="text-xs text-slate-800 leading-relaxed">{answer.answer}</p>
            <div>
              <p className="text-[11px] font-semibold text-indigo-900 mb-1">Recommended Next Steps:</p>
              <ul className="list-disc pl-4 space-y-1 text-xs text-slate-700">
                {answer.recommended_next_steps?.map((s: string, i: number) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>

      {/* Program Eligibility Matcher */}
      <div className="xl:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-semibold text-slate-900 flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-emerald-600" />
              Program Eligibility & ROI Explorer
            </h3>
            <p className="text-xs text-slate-500">Live eligibility scoring for CGPA {cgpa.toFixed(1)}</p>
          </div>
          <div className="flex gap-2">
            <select
              value={region}
              onChange={(e) => setRegion(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs bg-white"
            >
              <option value="All">All Regions</option>
              <option value="India">India</option>
              <option value="United States">United States</option>
              <option value="Germany">Germany / Europe</option>
              <option value="United Kingdom">United Kingdom</option>
            </select>
            <select
              value={degreeLevel}
              onChange={(e) => setDegreeLevel(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs bg-white"
            >
              <option value="All">All Levels</option>
              <option value="Postgraduate">Postgraduate</option>
              <option value="Undergraduate">Undergraduate</option>
            </select>
          </div>
        </div>

        <div className="space-y-3">
          {matches.map((m) => (
            <div key={m.id} className="p-4 rounded-2xl border border-slate-200/80 hover:border-indigo-300 transition">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3 h-3" /> {m.region}
                    </span>
                    <span>·</span>
                    <span>{m.institution_tier}</span>
                  </div>
                  <h4 className="font-bold text-slate-900 text-sm mt-1">{m.program}</h4>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                    m.match_status.includes('High')
                      ? 'bg-emerald-50 text-emerald-700'
                      : m.match_status.includes('Competitive')
                      ? 'bg-indigo-50 text-indigo-700'
                      : 'bg-amber-50 text-amber-700'
                  }`}
                >
                  {m.readiness_pct}% · {m.match_status}
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-2">{m.highlights}</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mt-3 text-[11px] bg-slate-50 p-2.5 rounded-xl">
                <div>
                  <span className="text-slate-500">Exams:</span>{' '}
                  <strong className="text-slate-800">{m.required_exams.join(', ')}</strong>
                </div>
                <div>
                  <span className="text-slate-500">Tuition:</span>{' '}
                  <strong className="text-slate-800">{m.tuition_estimate}</strong>
                </div>
                <div>
                  <span className="text-slate-500">Deadlines:</span>{' '}
                  <strong className="text-slate-800">{m.deadlines}</strong>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
