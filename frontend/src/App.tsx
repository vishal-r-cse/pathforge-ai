import { useEffect, useState } from 'react';
import {
  Activity,
  Bot,
  Compass,
  Cpu,
  FileSearch,
  LayoutDashboard,
  MessageSquare,
  Sparkles,
} from 'lucide-react';
import { api } from './api/client';
import { AdmissionAdvisorTab } from './components/AdmissionAdvisorTab';
import { CareerLearningTab } from './components/CareerLearningTab';
import { DashboardTab } from './components/DashboardTab';
import { InterviewStudioTab } from './components/InterviewStudioTab';
import { PerformanceStudentsTab } from './components/PerformanceStudentsTab';
import { ResumeAnalyzerTab } from './components/ResumeAnalyzerTab';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Overview & Analytics', icon: LayoutDashboard },
  { id: 'performance', label: 'Performance & Students', icon: Activity },
  { id: 'resume', label: 'AI Resume & ATS Lab', icon: FileSearch },
  { id: 'careers', label: 'Careers & Learning Path', icon: Compass },
  { id: 'interview', label: 'AI Interview Studio', icon: MessageSquare },
  { id: 'admissions', label: 'AI Admission Advisor', icon: Bot },
];

export function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [summary, setSummary] = useState<any>(null);
  const [health, setHealth] = useState<any>(null);

  const loadHeaderData = async () => {
    try {
      const [h, s] = await Promise.all([api.health(), api.dashboardSummary()]);
      setHealth(h);
      setSummary(s);
    } catch {
      // ignore initial startup retry
    }
  };

  useEffect(() => {
    loadHeaderData();
  }, [activeTab]);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full lg:w-64 lg:sticky lg:top-0 lg:h-screen bg-slate-950 text-slate-200 flex flex-col shrink-0 border-r border-slate-800">
        <div className="p-5 border-b border-slate-800/80 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-md">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-bold text-base text-white tracking-tight leading-none">PathForge AI</h1>
            <p className="text-[11px] text-indigo-300 mt-1">Education & Career Intel</p>
          </div>
        </div>

        <nav className="p-3 flex lg:flex-col gap-1 overflow-x-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition whitespace-nowrap ${
                  active
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white hover:bg-slate-900'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="mt-auto p-4 hidden lg:block">
          <div className="rounded-xl bg-slate-900 border border-slate-800 p-3.5 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-white">
              <Cpu className="w-4 h-4 text-emerald-400" />
              <span>AI Engine Status</span>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              {health ? health.mode : 'Connecting to FastAPI...'}
            </p>
            <div className="flex items-center gap-1.5 text-[11px] text-emerald-400">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Scikit-Learn + FastAPI Online</span>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-slate-200/80 px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 sticky top-0 z-20">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              {NAV_ITEMS.find((n) => n.id === activeTab)?.label}
            </h2>
            <p className="text-xs text-slate-500">
              SVC Buildathon 2026 · AI-Powered Education & Career Intelligence Platform
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-semibold">
              {health?.gemini_configured ? `Gemini (${health.model})` : 'Hybrid ML + Grounded AI'}
            </span>
          </div>
        </header>

        <main className="flex-1 p-5 md:p-6 max-w-[1440px] w-full mx-auto">
          {activeTab === 'dashboard' && <DashboardTab summary={summary} onNavigate={setActiveTab} />}
          {activeTab === 'performance' && <PerformanceStudentsTab />}
          {activeTab === 'resume' && <ResumeAnalyzerTab />}
          {activeTab === 'careers' && <CareerLearningTab />}
          {activeTab === 'interview' && <InterviewStudioTab />}
          {activeTab === 'admissions' && <AdmissionAdvisorTab />}
        </main>
      </div>
    </div>
  );
}

export default App;
