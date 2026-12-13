import { useEffect, useState } from 'react';
import {
  Activity,
  Download,
  Github,
  Plus,
  Search,
  Sparkles,
  Trash2,
  TrendingUp,
  UserCheck,
  Users,
} from 'lucide-react';
import { api } from '../api/client';

const BRANCHES = [
  'Computer Science',
  'Data Science & AI',
  'Information Technology',
  'Electronics & Comm',
  'Mechanical',
];

const DEGREES = ['B.Tech', 'M.Tech', 'BCA/MCA'];

export function PerformanceStudentsTab() {
  const [features, setFeatures] = useState({
    branch: 'Computer Science',
    degree: 'B.Tech',
    cgpa: 8.3,
    attendance_pct: 87,
    coding_hours_per_week: 16,
    projects_completed: 4,
    internships: 1,
    hackathons_participated: 3,
    aptitude_score: 79,
    communication_score: 78,
    active_backlogs: 0,
    certifications: 3,
  });

  const [prediction, setPrediction] = useState<any>(null);
  const [predicting, setPredicting] = useState(false);

  const [students, setStudents] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [branchFilter, setBranchFilter] = useState('All');
  const [showAddModal, setShowAddModal] = useState(false);

  const [newStudent, setNewStudent] = useState({
    full_name: '',
    email: '',
    semester: 7,
    target_role: 'AI / Machine Learning Engineer',
    skills: 'python, scikit-learn, sql, fastapi',
    github_username: '',
  });

  const [ghUsername, setGhUsername] = useState('tiangolo');
  const [ghProfile, setGhProfile] = useState<any>(null);
  const [ghLoading, setGhLoading] = useState(false);
  const [ghError, setGhError] = useState('');

  const runPrediction = async (feat = features) => {
    setPredicting(true);
    try {
      const res = await api.mlPredict(feat);
      setPrediction(res);
    } finally {
      setPredicting(false);
    }
  };

  const loadStudents = async () => {
    const data = await api.listStudents(search, branchFilter);
    setStudents(data);
  };

  useEffect(() => {
    runPrediction(features);
  }, []);

  useEffect(() => {
    loadStudents();
  }, [search, branchFilter]);

  const handleSliderChange = (key: string, value: number | string) => {
    const updated = { ...features, [key]: value };
    setFeatures(updated);
    runPrediction(updated);
  };

  const handleLoadStudentToSimulator = (s: any) => {
    const updated = {
      branch: s.branch,
      degree: s.degree,
      cgpa: s.cgpa,
      attendance_pct: s.attendance_pct,
      coding_hours_per_week: s.coding_hours_per_week,
      projects_completed: s.projects_completed,
      internships: s.internships,
      hackathons_participated: s.hackathons_participated,
      aptitude_score: s.aptitude_score,
      communication_score: s.communication_score,
      active_backlogs: s.active_backlogs,
      certifications: s.certifications,
    };
    setFeatures(updated);
    runPrediction(updated);
    if (s.github_username) {
      setGhUsername(s.github_username);
    }
  };

  const handleCreateStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.createStudent({
      ...features,
      ...newStudent,
      skills: newStudent.skills
        .split(',')
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean),
    });
    setShowAddModal(false);
    setNewStudent({
      full_name: '',
      email: '',
      semester: 7,
      target_role: 'AI / Machine Learning Engineer',
      skills: 'python, scikit-learn, sql, fastapi',
      github_username: '',
    });
    loadStudents();
  };

  const handleDeleteStudent = async (id: number) => {
    await api.deleteStudent(id);
    loadStudents();
  };

  const handleFetchGithub = async () => {
    if (!ghUsername.trim()) return;
    setGhLoading(true);
    setGhError('');
    try {
      const data = await api.fetchGithubProfile(ghUsername);
      setGhProfile(data);
    } catch (err: any) {
      setGhError(err.message || 'Could not fetch GitHub profile');
      setGhProfile(null);
    } finally {
      setGhLoading(false);
    }
  };

  const exportCsv = () => {
    const headers = ['Code', 'Name', 'Branch', 'Degree', 'CGPA', 'PlacementProb%', 'ProjectedScore', 'RiskTier'];
    const rows = students.map((s) => [
      s.student_code,
      `"${s.full_name}"`,
      `"${s.branch}"`,
      s.degree,
      s.cgpa,
      s.placement_probability,
      s.projected_score,
      `"${s.risk_tier}"`,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'pathforge_student_cohort.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Simulator + Prediction Output */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Controls */}
        <div className="xl:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="font-semibold text-slate-900 flex items-center gap-2">
                <Activity className="w-4 h-4 text-indigo-600" />
                Student Performance & Placement Readiness Simulator
              </h3>
              <p className="text-xs text-slate-500">
                Adjust academic and technical indicators to run live Scikit-Learn ML inference
              </p>
            </div>
            <button
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition"
            >
              <Plus className="w-3.5 h-3.5" /> Save Profile to Cohort
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="text-xs font-medium text-slate-600">Academic Branch</label>
              <select
                value={features.branch}
                onChange={(e) => handleSliderChange('branch', e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {BRANCHES.map((b) => (
                  <option key={b}>{b}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600">Degree Program</label>
              <select
                value={features.degree}
                onChange={(e) => handleSliderChange('degree', e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {DEGREES.map((d) => (
                  <option key={d}>{d}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3.5">
            {[
              { key: 'cgpa', label: 'CGPA (0–10)', min: 4.5, max: 10, step: 0.05 },
              { key: 'attendance_pct', label: 'Attendance (%)', min: 45, max: 100, step: 1 },
              { key: 'coding_hours_per_week', label: 'Coding Practice (hrs/wk)', min: 0, max: 35, step: 0.5 },
              { key: 'projects_completed', label: 'Deployed Projects', min: 0, max: 12, step: 1 },
              { key: 'internships', label: 'Internships Completed', min: 0, max: 4, step: 1 },
              { key: 'hackathons_participated', label: 'Hackathons', min: 0, max: 10, step: 1 },
              { key: 'aptitude_score', label: 'Aptitude Test Score (%)', min: 30, max: 100, step: 1 },
              { key: 'communication_score', label: 'Communication Score (%)', min: 30, max: 100, step: 1 },
              { key: 'certifications', label: 'Verified Certifications', min: 0, max: 8, step: 1 },
              { key: 'active_backlogs', label: 'Active Backlogs', min: 0, max: 5, step: 1 },
            ].map((item) => (
              <div key={item.key}>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-medium text-slate-700">{item.label}</span>
                  <span className="font-bold text-indigo-600">{(features as any)[item.key]}</span>
                </div>
                <input
                  type="range"
                  min={item.min}
                  max={item.max}
                  step={item.step}
                  value={(features as any)[item.key]}
                  onChange={(e) => handleSliderChange(item.key, Number(e.target.value))}
                  className="w-full accent-indigo-600 cursor-pointer"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Prediction Card + GitHub Integration */}
        <div className="xl:col-span-5 space-y-5">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-slate-900 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-emerald-600" />
                Real-Time ML Prediction
              </h3>
              {predicting && <span className="text-xs text-slate-400">Updating...</span>}
            </div>

            {prediction && (
              <>
                <div className="grid grid-cols-2 gap-3 mb-4">
                  <div className="p-4 rounded-xl bg-gradient-to-br from-indigo-50 to-violet-50 border border-indigo-100">
                    <p className="text-xs font-medium text-indigo-700">Placement Probability</p>
                    <p className="text-3xl font-extrabold text-indigo-900 mt-1">
                      {prediction.placement_probability}%
                    </p>
                    <p className="text-[11px] font-medium text-indigo-600 mt-1">{prediction.risk_tier}</p>
                  </div>
                  <div className="p-4 rounded-xl bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-100">
                    <p className="text-xs font-medium text-emerald-700">Projected Academic Index</p>
                    <p className="text-3xl font-extrabold text-emerald-900 mt-1">
                      {prediction.projected_score}
                      <span className="text-sm font-normal text-emerald-700"> / 100</span>
                    </p>
                    <p className="text-[11px] font-medium text-emerald-600 mt-1">RandomForestRegressor</p>
                  </div>
                </div>

                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                  Explainable Feature Drivers
                </p>
                <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                  {prediction.drivers.slice(0, 5).map((d: any) => (
                    <div
                      key={d.factor}
                      className="flex items-center justify-between text-xs px-3 py-2 rounded-lg bg-slate-50 border border-slate-200/60"
                    >
                      <div>
                        <span className="font-medium text-slate-800">{d.factor}</span>
                        <span className="text-slate-500 ml-2">({d.value})</span>
                      </div>
                      <span
                        className={`font-semibold px-2 py-0.5 rounded-full ${
                          d.delta >= 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {d.delta >= 0 ? `+${d.delta}` : d.delta} pts
                      </span>
                    </div>
                  ))}
                </div>

                <div className="mt-4 p-3 rounded-xl bg-amber-50/70 border border-amber-200/70">
                  <p className="text-xs font-semibold text-amber-900 flex items-center gap-1.5 mb-1">
                    <Sparkles className="w-3.5 h-3.5" /> Personalized Action Plan
                  </p>
                  <ul className="space-y-1 text-xs text-amber-900/90 list-disc pl-4">
                    {prediction.recommendations.slice(0, 3).map((rec: string, idx: number) => (
                      <li key={idx}>{rec}</li>
                    ))}
                  </ul>
                </div>
              </>
            )}
          </div>

          {/* Live GitHub API Integration */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
            <h3 className="font-semibold text-slate-900 flex items-center gap-2 text-sm mb-2">
              <Github className="w-4 h-4 text-slate-800" />
              GitHub Portfolio Verification (Live REST API)
            </h3>
            <div className="flex gap-2">
              <input
                type="text"
                value={ghUsername}
                onChange={(e) => setGhUsername(e.target.value)}
                placeholder="GitHub username (e.g. tiangolo)"
                className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                onClick={handleFetchGithub}
                disabled={ghLoading}
                className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition disabled:opacity-50"
              >
                {ghLoading ? 'Fetching...' : 'Analyze'}
              </button>
            </div>
            {ghError && <p className="text-xs text-rose-600 mt-2">{ghError}</p>}
            {ghProfile && (
              <div className="mt-3 p-3 rounded-xl bg-slate-50 border border-slate-200/70 space-y-2">
                <div className="flex items-center gap-3">
                  {ghProfile.avatar_url && (
                    <img src={ghProfile.avatar_url} alt={ghProfile.username} className="w-9 h-9 rounded-full" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-900 truncate">{ghProfile.name}</p>
                    <p className="text-xs text-slate-500">
                      {ghProfile.public_repos} repos · {ghProfile.total_stars} stars · {ghProfile.followers} followers
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {ghProfile.top_languages.map((l: any) => (
                    <span
                      key={l.language}
                      className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700"
                    >
                      {l.language} ({l.count})
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Smart Student Management Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="font-semibold text-slate-900 flex items-center gap-2">
              <Users className="w-4 h-4 text-indigo-600" />
              Smart Student Management & Cohort Directory
            </h3>
            <p className="text-xs text-slate-500">Click any student row to inspect or simulate interventions</p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, ID, role..."
                className="pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <select
              value={branchFilter}
              onChange={(e) => setBranchFilter(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="All">All Branches</option>
              {BRANCHES.map((b) => (
                <option key={b}>{b}</option>
              ))}
            </select>
            <button
              onClick={exportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700"
            >
              <Download className="w-3.5 h-3.5" /> Export CSV
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="pb-2.5 font-medium">ID & Student</th>
                <th className="pb-2.5 font-medium">Program</th>
                <th className="pb-2.5 font-medium">CGPA</th>
                <th className="pb-2.5 font-medium">Projects / Int.</th>
                <th className="pb-2.5 font-medium">Readiness</th>
                <th className="pb-2.5 font-medium">Proj. Score</th>
                <th className="pb-2.5 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {students.map((s) => (
                <tr key={s.id} className="hover:bg-indigo-50/40 transition">
                  <td className="py-3">
                    <p className="font-semibold text-slate-900">{s.full_name}</p>
                    <p className="text-xs text-slate-500">
                      {s.student_code} · {s.target_role}
                    </p>
                  </td>
                  <td className="py-3 text-xs text-slate-600">
                    {s.degree} · {s.branch}
                  </td>
                  <td className="py-3 font-semibold text-slate-800">{s.cgpa.toFixed(2)}</td>
                  <td className="py-3 text-xs text-slate-600">
                    {s.projects_completed} proj · {s.internships} int
                  </td>
                  <td className="py-3">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        s.placement_probability >= 75
                          ? 'bg-emerald-50 text-emerald-700'
                          : s.placement_probability >= 48
                          ? 'bg-amber-50 text-amber-700'
                          : 'bg-rose-50 text-rose-700'
                      }`}
                    >
                      {s.placement_probability}%
                    </span>
                  </td>
                  <td className="py-3 font-medium text-slate-700">{s.projected_score}</td>
                  <td className="py-3 text-right space-x-1.5">
                    <button
                      onClick={() => handleLoadStudentToSimulator(s)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-medium"
                    >
                      <UserCheck className="w-3.5 h-3.5" /> Simulate
                    </button>
                    <button
                      onClick={() => handleDeleteStudent(s.id)}
                      className="inline-flex items-center p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                      title="Delete student"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Student Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateStudent}
            className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 shadow-xl space-y-4"
          >
            <h4 className="text-lg font-bold text-slate-900">Add Student to Cohort</h4>
            <p className="text-xs text-slate-500">
              Uses the current simulator metrics (CGPA {features.cgpa}, {features.projects_completed} projects) and scores automatically.
            </p>
            <div className="space-y-3">
              <input
                required
                placeholder="Full Name"
                value={newStudent.full_name}
                onChange={(e) => setNewStudent({ ...newStudent, full_name: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                required
                type="email"
                placeholder="Email Address"
                value={newStudent.email}
                onChange={(e) => setNewStudent({ ...newStudent, email: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                placeholder="Target Role"
                value={newStudent.target_role}
                onChange={(e) => setNewStudent({ ...newStudent, target_role: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                placeholder="Skills (comma-separated)"
                value={newStudent.skills}
                onChange={(e) => setNewStudent({ ...newStudent, skills: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                placeholder="GitHub Username (optional)"
                value={newStudent.github_username}
                onChange={(e) => setNewStudent({ ...newStudent, github_username: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
              >
                Save & Score Student
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
