const TOKEN_KEY = 'studyai_auth_token';
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
}

async function request(path, options = {}) {
  const token = getStoredToken();
  const isFormData = options.body instanceof FormData;
  const headers = {
    'ngrok-skip-browser-warning': 'true',
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(options.headers || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const url = API_BASE_URL && path.startsWith('/') ? `${API_BASE_URL}${path}` : path;
  const res = await fetch(url, {
    ...options,
    headers,
    credentials: 'include',
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export const api = {
  health: () => request('/api/health'),

  // Auth
  me: () => request('/api/auth/me'),
  register: (payload) => request('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) => request('/api/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  googleLogin: (payload) => request('/api/auth/google', { method: 'POST', body: JSON.stringify(payload) }),
  logout: () => request('/api/auth/logout', { method: 'POST' }),

  // Analytics
  getAnalytics: () => request('/api/analytics'),

  // Materials / Summaries
  getMaterials: () => request('/api/materials'),
  summarizeNotes: (payload) =>
    payload instanceof FormData
      ? request('/api/materials/summarize', { method: 'POST', body: payload })
      : request('/api/materials/summarize', { method: 'POST', body: JSON.stringify(payload) }),
  deleteMaterial: (id) => request(`/api/materials/${id}`, { method: 'DELETE' }),

  // Flashcards
  getDecks: () => request('/api/flashcards/decks'),
  getDeck: (id) => request(`/api/flashcards/decks/${id}`),
  generateDeck: (payload) => request('/api/flashcards/decks/generate', { method: 'POST', body: JSON.stringify(payload) }),
  reviewCard: (deckId, cardId, rating) =>
    request(`/api/flashcards/decks/${deckId}/cards/${cardId}/review`, {
      method: 'POST',
      body: JSON.stringify({ rating }),
    }),
  deleteDeck: (id) => request(`/api/flashcards/decks/${id}`, { method: 'DELETE' }),

  // Quizzes
  getQuizzes: () => request('/api/quizzes'),
  generateQuiz: (payload) => request('/api/quizzes/generate', { method: 'POST', body: JSON.stringify(payload) }),
  submitQuiz: (quizId, answers) =>
    request(`/api/quizzes/${quizId}/submit`, { method: 'POST', body: JSON.stringify({ answers }) }),

  // Scheduler
  getSessions: () => request('/api/scheduler/sessions'),
  createSession: (payload) => request('/api/scheduler/sessions', { method: 'POST', body: JSON.stringify(payload) }),
  updateSession: (id, payload) =>
    request(`/api/scheduler/sessions/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteSession: (id) => request(`/api/scheduler/sessions/${id}`, { method: 'DELETE' }),
  autoPlan: (payload) => request('/api/scheduler/auto-plan', { method: 'POST', body: JSON.stringify(payload) }),

  // Settings
  getSettings: () => request('/api/settings'),
  updateAssistantMode: (mode) => request('/api/settings/mode', { method: 'POST', body: JSON.stringify({ mode }) }),
  resetSeed: () => request('/api/settings/reset-seed', { method: 'POST' }),
};
