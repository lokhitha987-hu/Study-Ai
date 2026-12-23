import React, { useEffect, useState } from 'react';
import { RefreshCw, Cloud, LogOut, Sparkles, User } from 'lucide-react';
import { api } from '../api.js';

const MODE_KEY = 'studyai_assistant_mode';

const ASSISTANT_MODES = [
  {
    id: 'deep',
    label: 'Deep Study Mode',
    description: 'Thorough explanations, nuanced takeaways, and deeper exam synthesis.',
  },
  {
    id: 'balanced',
    label: 'Balanced Mode',
    description: 'Well-paced summaries, active-recall cards, and adaptive checkpoints.',
  },
  {
    id: 'quick',
    label: 'Quick Revision Mode',
    description: 'Crisp bullet highlights and fast flashcards for last-minute review.',
  },
];

export default function Settings({ user, onLogout }) {
  const [counts, setCounts] = useState(null);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState(() => {
    try {
      return localStorage.getItem(MODE_KEY) || 'deep';
    } catch {
      return 'deep';
    }
  });
  const [savingMode, setSavingMode] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const res = await api.getSettings();
        if (active) setCounts(res.storage || null);
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, []);

  async function handleModeChange(nextModeId) {
    const selected = ASSISTANT_MODES.find((m) => m.id === nextModeId) || ASSISTANT_MODES[0];
    setMode(selected.id);
    setSavingMode(true);
    setNotice('');
    setError('');
    try {
      localStorage.setItem(MODE_KEY, selected.id);
    } catch {
      // ignore storage errors
    }
    try {
      await api.updateAssistantMode(selected.id);
      setNotice(`Study Assistant switched to ${selected.label}.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingMode(false);
    }
  }

  async function handleReset() {
    setResetting(true);
    setNotice('');
    setError('');
    try {
      const res = await api.resetSeed();
      setCounts(res.storage || null);
      setNotice('Sample study materials restored cleanly.');
    } catch (err) {
      setError(err.message);
    } finally {
      setResetting(false);
    }
  }

  const activeMode = ASSISTANT_MODES.find((m) => m.id === mode) || ASSISTANT_MODES[0];
  const initials = (user?.name || 'S')
    .split(/\s+/)
    .map((p) => p[0]?.toUpperCase())
    .slice(0, 2)
    .join('');

  if (loading) return <div className="row"><span className="spinner" /> Loading account…</div>;

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <h1 className="page-title">Account &amp; Preferences</h1>
          <p className="page-subtitle">Manage your profile, study assistant style, and synced workspace data.</p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {notice && <div className="alert alert-success">{notice}</div>}

      <div className="grid-2">
        <div className="card">
          <div className="row-between" style={{ marginBottom: 18 }}>
            <div>
              <div className="card-title">User Profile</div>
              <div className="card-sub" style={{ marginBottom: 0 }}>Your signed-in StudyAI account</div>
            </div>
            <User size={18} color="#57534E" />
          </div>

          <div className="row" style={{ gap: 14, padding: '14px 16px', background: '#F6F3EC', borderRadius: 10, marginBottom: 18 }}>
            <div className="avatar" style={{ width: 46, height: 46, fontSize: 16 }}>{initials}</div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 600, fontSize: 16 }}>{user?.name || 'Student'}</div>
              <div className="muted" style={{ fontSize: 13.5, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {user?.email || 'Not signed in'}
              </div>
            </div>
          </div>

          <button id="btn-settings-signout" className="btn btn-secondary" onClick={onLogout}>
            <LogOut size={15} /> Sign Out
          </button>
        </div>

        <div className="card">
          <div className="row-between" style={{ marginBottom: 14 }}>
            <div>
              <div className="card-title">Study Assistant Mode</div>
              <div className="card-sub" style={{ marginBottom: 0 }}>Tune how summaries, cards, and quizzes adapt</div>
            </div>
            <Sparkles size={18} color="#C2410C" />
          </div>

          <div className="field" style={{ marginBottom: 12 }}>
            <label htmlFor="assistant-mode-select">Assistant Mode</label>
            <select
              id="assistant-mode-select"
              className="select"
              value={mode}
              disabled={savingMode}
              onChange={(e) => handleModeChange(e.target.value)}
            >
              {ASSISTANT_MODES.map((m) => (
                <option key={m.id} value={m.id}>{m.label}</option>
              ))}
            </select>
          </div>

          <p className="muted" style={{ fontSize: 13.5, lineHeight: 1.55 }}>
            {activeMode.description}
          </p>
        </div>
      </div>

      <div className="card">
        <div className="row-between" style={{ marginBottom: 16 }}>
          <div>
            <div className="card-title">Workspace Data</div>
            <div className="card-sub" style={{ marginBottom: 0 }}>Your notes, decks, quiz history, and study schedule</div>
          </div>
          <span className="badge badge-sage" style={{ padding: '6px 12px', fontSize: 12.5 }}>
            <Cloud size={14} /> Cloud Sync: Active
          </span>
        </div>

        <div className="grid-4" style={{ gap: 12, marginBottom: 20 }}>
          <div style={{ padding: '12px 14px', background: '#F6F3EC', borderRadius: 8 }}>
            <div className="subtle" style={{ fontSize: 12 }}>Summaries</div>
            <div className="serif" style={{ fontSize: 24 }}>{counts?.materials ?? 0}</div>
          </div>
          <div style={{ padding: '12px 14px', background: '#F6F3EC', borderRadius: 8 }}>
            <div className="subtle" style={{ fontSize: 12 }}>Flashcard Decks</div>
            <div className="serif" style={{ fontSize: 24 }}>
              {counts?.decks ?? 0} <span className="muted" style={{ fontSize: 13.5 }}>({counts?.cards ?? 0} cards)</span>
            </div>
          </div>
          <div style={{ padding: '12px 14px', background: '#F6F3EC', borderRadius: 8 }}>
            <div className="subtle" style={{ fontSize: 12 }}>Quizzes</div>
            <div className="serif" style={{ fontSize: 24 }}>
              {counts?.quizzes ?? 0} <span className="muted" style={{ fontSize: 13.5 }}>({counts?.quiz_attempts ?? 0} done)</span>
            </div>
          </div>
          <div style={{ padding: '12px 14px', background: '#F6F3EC', borderRadius: 8 }}>
            <div className="subtle" style={{ fontSize: 12 }}>Study Sessions</div>
            <div className="serif" style={{ fontSize: 24 }}>{counts?.sessions ?? 0}</div>
          </div>
        </div>

        <button id="btn-reset-sample" className="btn btn-secondary" onClick={handleReset} disabled={resetting}>
          {resetting ? <span className="spinner" /> : <RefreshCw size={14} />}
          Reset Sample Data
        </button>
      </div>
    </div>
  );
}
