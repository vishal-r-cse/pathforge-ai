const API_BASE = '/api';

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      ...(options?.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...options?.headers,
    },
    ...options,
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      message = data.detail || message;
    } catch {
      // ignore parse failure
    }
    throw new Error(message);
  }
  return res.json();
}

export const api = {
  health: () => request<{ status: string; gemini_configured: boolean; model: string; mode: string }>('/health'),
  dashboardSummary: () => request<any>('/dashboard/summary'),
  mlMetrics: () => request<any>('/ml/metrics'),
  mlPredict: (payload: any) => request<any>('/ml/predict', { method: 'POST', body: JSON.stringify(payload) }),
  listStudents: (search = '', branch = '') =>
    request<any[]>(`/students?search=${encodeURIComponent(search)}&branch=${encodeURIComponent(branch)}`),
  createStudent: (payload: any) => request<any>('/students', { method: 'POST', body: JSON.stringify(payload) }),
  deleteStudent: (id: number) => request<any>(`/students/${id}`, { method: 'DELETE' }),
  analyzeResumeText: (payload: any) =>
    request<any>('/resume/analyze', { method: 'POST', body: JSON.stringify(payload) }),
  analyzeResumePdf: (formData: FormData) =>
    request<any>('/resume/analyze-pdf', { method: 'POST', body: formData }),
  careerTracks: () => request<any[]>('/careers/tracks'),
  recommendCareers: (payload: any) =>
    request<any>('/careers/recommend', { method: 'POST', body: JSON.stringify(payload) }),
  listLearningPaths: () => request<any[]>('/learning-paths'),
  generateLearningPath: (payload: any) =>
    request<any>('/learning-paths/generate', { method: 'POST', body: JSON.stringify(payload) }),
  toggleLearningModule: (payload: { path_id: number; week_number: number; completed: boolean }) =>
    request<any>('/learning-paths/toggle', { method: 'PATCH', body: JSON.stringify(payload) }),
  generateInterviewQuestion: (payload: any) =>
    request<any>('/interview/question', { method: 'POST', body: JSON.stringify(payload) }),
  evaluateInterviewAnswer: (payload: any) =>
    request<any>('/interview/evaluate', { method: 'POST', body: JSON.stringify(payload) }),
  interviewHistory: () => request<any[]>('/interview/history'),
  admissionsPrograms: () => request<any[]>('/admissions/programs'),
  admissionsEligibility: (payload: any) =>
    request<any[]>('/admissions/eligibility', { method: 'POST', body: JSON.stringify(payload) }),
  admissionsAsk: (payload: any) =>
    request<any>('/admissions/ask', { method: 'POST', body: JSON.stringify(payload) }),
  fetchGithubProfile: (username: string) =>
    request<any>(`/integrations/github/${encodeURIComponent(username)}`),
};
