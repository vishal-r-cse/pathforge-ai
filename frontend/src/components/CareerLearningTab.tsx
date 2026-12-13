import { useEffect, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Circle,
  Compass,
  Layers,
  Sparkles,
  Target,
} from 'lucide-react';
import { api } from '../api/client';

export function CareerLearningTab() {
  const [skillsInput, setSkillsInput] = useState('python, scikit-learn, sql, fastapi, react, git');
  const [cgpa, setCgpa] = useState(8.3);
  const [branch, setBranch] = useState('Computer Science');
  const [interests, setInterests] = useState('AI, Machine Learning, Backend Engineering');

  const [recommendations, setRecommendations] = useState<any[]>([]);
  const [recLoading, setRecLoading] = useState(false);

  const [targetRole, setTargetRole] = useState('AI / Machine Learning Engineer');
  const [hoursPerWeek, setHoursPerWeek] = useState(12);
  const [weeksTotal, setWeeksTotal] = useState(6);
  const [activePath, setActivePath] = useState<any>(null);
  const [savedPaths, setSavedPaths] = useState<any[]>([]);
  const [pathLoading, setPathLoading] = useState(false);

  const runRecommend = async () => {
    setRecLoading(true);
    try {
      const skills = skillsInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await api.recommendCareers({
        skills,
        cgpa,
        branch,
        interests: interests.split(',').map((s) => s.trim()),
      });
      setRecommendations(res.recommendations || []);
    } finally {
      setRecLoading(false);
    }
  };

  const loadPaths = async () => {
    const list = await api.listLearningPaths();
    setSavedPaths(list);
    if (list.length > 0 && !activePath) {
      setActivePath(list[0]);
    }
  };

  useEffect(() => {
    runRecommend();
    loadPaths();
  }, []);

  const handleGeneratePath = async (roleOverride?: string) => {
    const role = roleOverride || targetRole;
    if (roleOverride) setTargetRole(roleOverride);
    setPathLoading(true);
    try {
      const skills = skillsInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const plan = await api.generateLearningPath({
        student_name: 'Aarav Sharma',
        target_role: role,
        current_skills: skills,
        hours_per_week: hoursPerWeek,
        weeks_total: weeksTotal,
      });
      setActivePath(plan);
      loadPaths();
    } finally {
      setPathLoading(false);
    }
  };

  const handleToggleModule = async (weekNumber: number, completed: boolean) => {
    if (!activePath?.id) return;
    const updated = await api.toggleLearningModule({
      path_id: activePath.id,
      week_number: weekNumber,
      completed,
    });
    setActivePath({ ...activePath, modules: updated.modules });
  };

  const completedCount = activePath?.modules?.filter((m: any) => m.completed).length || 0;
  const totalModules = activePath?.modules?.length || 1;
  const progressPct = Math.round((completedCount / totalModules) * 100);

  return (
    <div className="space-y-6">
      {/* Career Recommendation Engine */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-5">
          <div>
            <h3 className="font-semibold text-slate-900 flex items-center gap-2">
              <Compass className="w-4 h-4 text-indigo-600" />
              Career Recommendation Engine
            </h3>
            <p className="text-xs text-slate-500">
              Matches your verified skills, CGPA, and interests against industry career tracks
            </p>
          </div>
          <button
            onClick={runRecommend}
            disabled={recLoading}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition shrink-0"
          >
            {recLoading ? 'Scoring Tracks...' : 'Compute Career Matches'}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-5">
          <div className="md:col-span-2">
            <label className="text-xs font-medium text-slate-600">Current Skills (comma-separated)</label>
            <input
              value={skillsInput}
              onChange={(e) => setSkillsInput(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-600">Interests</label>
            <input
              value={interests}
              onChange={(e) => setInterests(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-600">CGPA ({cgpa})</label>
            <input
              type="range"
              min={5}
              max={10}
              step={0.1}
              value={cgpa}
              onChange={(e) => setCgpa(Number(e.target.value))}
              className="mt-3 w-full accent-indigo-600"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {recommendations.slice(0, 6).map((rec, idx) => (
            <div
              key={rec.id}
              className={`rounded-2xl border p-4 transition flex flex-col justify-between ${
                idx === 0 ? 'border-indigo-300 bg-indigo-50/30 shadow-sm' : 'border-slate-200 bg-white'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600">
                      {rec.category}
                    </span>
                    <h4 className="font-bold text-slate-900 text-sm mt-0.5">{rec.title}</h4>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-indigo-600 text-white text-xs font-bold shrink-0">
                    {rec.fit_score}% Fit
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-2 leading-relaxed">{rec.summary}</p>
                <div className="mt-3 flex items-center justify-between text-[11px] text-slate-500">
                  <span>India: <strong className="text-slate-800">{rec.avg_entry_ctc_inr}</strong></span>
                  <span>Demand: <strong className="text-emerald-700">{rec.demand_level}</strong></span>
                </div>

                {rec.skills_to_learn.length > 0 && (
                  <div className="mt-3">
                    <p className="text-[11px] font-semibold text-slate-500 mb-1">Next Skills to Acquire:</p>
                    <div className="flex flex-wrap gap-1">
                      {rec.skills_to_learn.map((s: string) => (
                        <span key={s} className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 text-[11px]">
                          + {s}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <button
                onClick={() => handleGeneratePath(rec.title)}
                className="mt-4 w-full py-2 rounded-xl border border-indigo-200 hover:bg-indigo-600 hover:text-white text-indigo-700 text-xs font-semibold transition flex items-center justify-center gap-1.5"
              >
                <Target className="w-3.5 h-3.5" /> Build Learning Roadmap
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Personalized Learning Path Generator */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-4 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
          <h3 className="font-semibold text-slate-900 flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-amber-600" />
            Personalized Learning Path Generator
          </h3>
          <div className="space-y-3">
            <div>
              <label className="text-xs font-medium text-slate-600">Target Career Track</label>
              <select
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs bg-white"
              >
                {recommendations.map((r) => (
                  <option key={r.id}>{r.title}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600">Weekly Study Commitment ({hoursPerWeek} hrs)</label>
              <input
                type="range"
                min={4}
                max={30}
                value={hoursPerWeek}
                onChange={(e) => setHoursPerWeek(Number(e.target.value))}
                className="mt-1 w-full accent-indigo-600"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600">Roadmap Duration ({weeksTotal} weeks)</label>
              <input
                type="range"
                min={3}
                max={10}
                value={weeksTotal}
                onChange={(e) => setWeeksTotal(Number(e.target.value))}
                className="mt-1 w-full accent-indigo-600"
              />
            </div>
            <button
              onClick={() => handleGeneratePath()}
              disabled={pathLoading}
              className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition flex items-center justify-center gap-2"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {pathLoading ? 'Generating Curriculum...' : 'Generate Personalized Roadmap'}
            </button>
          </div>

          {savedPaths.length > 0 && (
            <div className="pt-3 border-t border-slate-100">
              <p className="text-xs font-semibold text-slate-500 mb-2">Saved Roadmaps</p>
              <div className="space-y-1.5">
                {savedPaths.slice(0, 4).map((p) => (
                  <button
                    key={p.id}
                    onClick={() => setActivePath(p)}
                    className={`w-full text-left px-3 py-2 rounded-xl text-xs border transition ${
                      activePath?.id === p.id
                        ? 'bg-indigo-50 border-indigo-200 text-indigo-800 font-semibold'
                        : 'bg-slate-50 border-slate-200/60 text-slate-700'
                    }`}
                  >
                    {p.target_role} · {p.weeks_total} wks
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="xl:col-span-8 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
          {!activePath ? (
            <div className="text-center py-12">
              <Layers className="w-9 h-9 text-indigo-400 mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-800">No Active Roadmap Selected</p>
              <p className="text-xs text-slate-500 mt-1">
                Pick a recommended career above or click <strong>Generate Personalized Roadmap</strong>.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600">
                    {activePath.ai_provider || 'Curriculum Roadmap'}
                  </span>
                  <h4 className="text-lg font-bold text-slate-900">{activePath.target_role}</h4>
                  {activePath.overview && <p className="text-xs text-slate-600 mt-0.5">{activePath.overview}</p>}
                </div>
                <div className="text-right">
                  <p className="text-xs text-slate-500">Completion Progress</p>
                  <p className="text-xl font-extrabold text-indigo-600">{progressPct}%</p>
                </div>
              </div>

              <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-indigo-600 h-2 rounded-full transition-all"
                  style={{ width: `${progressPct}%` }}
                />
              </div>

              <div className="space-y-2.5">
                {activePath.modules?.map((mod: any) => (
                  <div
                    key={mod.week}
                    onClick={() => handleToggleModule(mod.week, !mod.completed)}
                    className={`p-3.5 rounded-xl border cursor-pointer transition flex items-start gap-3 ${
                      mod.completed
                        ? 'bg-emerald-50/50 border-emerald-200'
                        : 'bg-slate-50/70 border-slate-200 hover:border-indigo-300'
                    }`}
                  >
                    <div className="mt-0.5">
                      {mod.completed ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                      ) : (
                        <Circle className="w-5 h-5 text-slate-400" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className={`text-sm font-semibold ${mod.completed ? 'line-through text-slate-500' : 'text-slate-900'}`}>
                          Week {mod.week}: {mod.title}
                        </p>
                        <span className="text-[11px] text-slate-500">{mod.estimated_hours} hrs</span>
                      </div>
                      <p className="text-xs text-slate-600 mt-1">
                        <strong>Deliverable:</strong> {mod.deliverable}
                      </p>
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {(mod.focus_skills || []).map((s: string) => (
                          <span key={s} className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[11px] text-slate-700">
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
