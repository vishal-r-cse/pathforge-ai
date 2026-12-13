import {
  Activity,
  Award,
  BarChart3,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Cpu,
  FileSearch,
  GraduationCap,
  MessageSquare,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

interface DashboardTabProps {
  summary: any;
  onNavigate: (tab: string) => void;
}

export function DashboardTab({ summary, onNavigate }: DashboardTabProps) {
  if (!summary) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 animate-pulse">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-28 rounded-2xl bg-white border border-slate-200 p-5" />
        ))}
      </div>
    );
  }

  const { kpis, branch_breakdown, recent_students, model_metrics } = summary;
  const clsMetrics = model_metrics?.placement_classifier || {};
  const regMetrics = model_metrics?.performance_regressor || {};
  const featImportances = (clsMetrics.feature_importances_pct || []).slice(0, 7);

  const statCards = [
    {
      label: 'Cohort Students',
      value: kpis.total_students,
      sub: `${kpis.placement_ready_count} placement-ready`,
      icon: Users,
      accent: 'text-indigo-600 bg-indigo-50',
    },
    {
      label: 'Avg Placement Readiness',
      value: `${kpis.avg_placement_readiness}%`,
      sub: 'ML Ensemble Probability',
      icon: TrendingUp,
      accent: 'text-emerald-600 bg-emerald-50',
    },
    {
      label: 'Cohort Mean CGPA',
      value: kpis.avg_cgpa,
      sub: `${kpis.at_risk_count} flagged for mentoring`,
      icon: GraduationCap,
      accent: 'text-amber-600 bg-amber-50',
    },
    {
      label: 'Classifier ROC-AUC',
      value: clsMetrics.roc_auc ? `${(clsMetrics.roc_auc * 100).toFixed(1)}%` : '—',
      sub: `Trained on ${model_metrics?.dataset?.rows || 2500} records`,
      icon: Cpu,
      accent: 'text-violet-600 bg-violet-50',
    },
  ];

  const quickModules = [
    {
      id: 'performance',
      title: 'ML Readiness Simulator',
      desc: 'Predict placement odds & manage cohort risk',
      icon: Activity,
      color: 'from-indigo-500 to-violet-600',
    },
    {
      id: 'resume',
      title: 'AI Resume & ATS Lab',
      desc: 'PDF skill extraction & bullet rewrites',
      icon: FileSearch,
      color: 'from-emerald-500 to-teal-600',
    },
    {
      id: 'careers',
      title: 'Career & Learning Path',
      desc: 'Role fit scoring & week-by-week roadmap',
      icon: BookOpen,
      color: 'from-amber-500 to-orange-600',
    },
    {
      id: 'interview',
      title: 'AI Interview Studio',
      desc: 'Role-tailored mocks with rubric scoring',
      icon: MessageSquare,
      color: 'from-sky-500 to-blue-600',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-indigo-900 text-white p-6 md:p-7 shadow-sm">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-medium text-indigo-200 mb-3">
              <Sparkles className="w-3.5 h-3.5" />
              SVC Buildathon 2026 · Problem Statement 01 · Hybrid ML + LLM Platform
            </div>
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight">
              PathForge AI Career & Education Intelligence
            </h2>
            <p className="mt-2 text-sm md:text-base text-slate-300 leading-relaxed">
              Unified student analytics combining calibrated Scikit-Learn prediction pipelines, ATS resume intelligence,
              personalized learning roadmaps, mock interview scoring, and RAG admission guidance.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              onClick={() => onNavigate('performance')}
              className="px-4 py-2.5 rounded-xl bg-indigo-500 hover:bg-indigo-400 text-sm font-semibold text-white transition shadow-sm"
            >
              Launch ML Predictor
            </button>
            <button
              onClick={() => onNavigate('resume')}
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-sm font-semibold text-white transition"
            >
              Analyze Resume
            </button>
          </div>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm hover:shadow-md transition"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-500">{card.label}</p>
                  <p className="mt-2 text-3xl font-bold text-slate-900">{card.value}</p>
                  <p className="mt-1 text-xs text-slate-500">{card.sub}</p>
                </div>
                <div className={`p-2.5 rounded-xl ${card.accent}`}>
                  <Icon className="w-5 h-5" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick Launch Modules */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {quickModules.map((m) => {
          const Icon = m.icon;
          return (
            <button
              key={m.id}
              onClick={() => onNavigate(m.id)}
              className="text-left group bg-white rounded-2xl border border-slate-200/80 p-4 hover:border-indigo-300 hover:shadow-md transition flex items-center gap-3.5"
            >
              <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${m.color} text-white flex items-center justify-center shrink-0 shadow-sm`}>
                <Icon className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="font-semibold text-sm text-slate-900 group-hover:text-indigo-600 transition truncate">
                  {m.title}
                </p>
                <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{m.desc}</p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Analytics Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Branch Readiness Chart */}
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-semibold text-slate-900 flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-indigo-600" />
                Department Placement Readiness (%)
              </h3>
              <p className="text-xs text-slate-500">Live cohort average predicted by GradientBoostingClassifier</p>
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={branch_breakdown} margin={{ top: 10, right: 12, left: -12, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="branch" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#475569' }} />
                <Tooltip
                  contentStyle={{ borderRadius: '12px', borderColor: '#e2e8f0', fontSize: '12px' }}
                  formatter={(v: any) => [`${v}%`, 'Avg Readiness']}
                />
                <Bar dataKey="avg_readiness" radius={[8, 8, 0, 0]} maxBarSize={48}>
                  {branch_breakdown.map((_: any, idx: number) => (
                    <Cell key={idx} fill={['#4f46e5', '#0ea5e9', '#10b981', '#8b5cf6', '#f59e0b'][idx % 5]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* ML Feature Importance Chart */}
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-semibold text-slate-900 flex items-center gap-2">
                <Cpu className="w-4 h-4 text-violet-600" />
                ML Model Feature Importance (%)
              </h3>
              <p className="text-xs text-slate-500">Top predictive drivers across {model_metrics?.dataset?.rows || 2500} student records</p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-violet-50 text-violet-700 border border-violet-200">
              Acc: {clsMetrics.accuracy ? `${(clsMetrics.accuracy * 100).toFixed(1)}%` : '—'}
            </span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={featImportances}
                layout="vertical"
                margin={{ top: 5, right: 16, left: 30, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis
                  dataKey="feature"
                  type="category"
                  width={125}
                  tick={{ fontSize: 11, fill: '#334155' }}
                />
                <Tooltip
                  contentStyle={{ borderRadius: '12px', borderColor: '#e2e8f0', fontSize: '12px' }}
                  formatter={(v: any) => [`${v}%`, 'Importance']}
                />
                <Bar dataKey="importance" fill="#7c3aed" radius={[0, 6, 6, 0]} barSize={18} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Model Card & Cohort Table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
          <h3 className="font-semibold text-slate-900 flex items-center gap-2 mb-3">
            <Award className="w-4 h-4 text-emerald-600" />
            Verified AI/ML Model Card
          </h3>
          <div className="space-y-3 text-sm">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
              <div className="flex items-center justify-between font-semibold text-slate-800">
                <span>Placement Classifier</span>
                <span className="text-xs text-indigo-600">{clsMetrics.algorithm}</span>
              </div>
              <div className="grid grid-cols-3 gap-2 mt-2.5 text-center">
                <div className="bg-white rounded-lg p-2 border border-slate-200/60">
                  <p className="text-[11px] text-slate-500">Accuracy</p>
                  <p className="font-bold text-slate-900">{((clsMetrics.accuracy || 0) * 100).toFixed(1)}%</p>
                </div>
                <div className="bg-white rounded-lg p-2 border border-slate-200/60">
                  <p className="text-[11px] text-slate-500">F1 Score</p>
                  <p className="font-bold text-slate-900">{((clsMetrics.f1_score || 0) * 100).toFixed(1)}%</p>
                </div>
                <div className="bg-white rounded-lg p-2 border border-slate-200/60">
                  <p className="text-[11px] text-slate-500">5-Fold AUC</p>
                  <p className="font-bold text-slate-900">{((clsMetrics.cv_5fold_roc_auc_mean || 0) * 100).toFixed(1)}%</p>
                </div>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
              <div className="flex items-center justify-between font-semibold text-slate-800">
                <span>Performance Regressor</span>
                <span className="text-xs text-emerald-600">{regMetrics.algorithm}</span>
              </div>
              <div className="grid grid-cols-3 gap-2 mt-2.5 text-center">
                <div className="bg-white rounded-lg p-2 border border-slate-200/60">
                  <p className="text-[11px] text-slate-500">R² Score</p>
                  <p className="font-bold text-slate-900">{regMetrics.r2_score ?? '—'}</p>
                </div>
                <div className="bg-white rounded-lg p-2 border border-slate-200/60">
                  <p className="text-[11px] text-slate-500">MAE</p>
                  <p className="font-bold text-slate-900">{regMetrics.mae ?? '—'}</p>
                </div>
                <div className="bg-white rounded-lg p-2 border border-slate-200/60">
                  <p className="text-[11px] text-slate-500">RMSE</p>
                  <p className="font-bold text-slate-900">{regMetrics.rmse ?? '—'}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-slate-900 flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-indigo-600" />
              Active Student Risk & Readiness Snapshot
            </h3>
            <button
              onClick={() => onNavigate('performance')}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              View all →
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="pb-2.5 font-medium">Student</th>
                  <th className="pb-2.5 font-medium">Branch</th>
                  <th className="pb-2.5 font-medium">CGPA</th>
                  <th className="pb-2.5 font-medium">Readiness</th>
                  <th className="pb-2.5 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recent_students.map((s: any) => (
                  <tr key={s.id} className="hover:bg-slate-50/80">
                    <td className="py-2.5">
                      <p className="font-medium text-slate-900">{s.full_name}</p>
                      <p className="text-xs text-slate-500">{s.target_role}</p>
                    </td>
                    <td className="py-2.5 text-xs text-slate-600">{s.branch}</td>
                    <td className="py-2.5 font-semibold text-slate-800">{s.cgpa.toFixed(2)}</td>
                    <td className="py-2.5 font-bold text-indigo-600">{s.placement_probability}%</td>
                    <td className="py-2.5">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                          s.placement_probability >= 75
                            ? 'bg-emerald-50 text-emerald-700'
                            : s.placement_probability >= 48
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        <CheckCircle2 className="w-3 h-3" />
                        {s.placement_probability >= 75 ? 'Ready' : s.placement_probability >= 48 ? 'Moderate' : 'At Risk'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
