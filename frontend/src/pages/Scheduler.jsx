import React, { useEffect, useState } from 'react';
import { Plus, Sparkles, CheckCircle2, Circle, Trash2 } from 'lucide-react';
import { api } from '../api.js';

export default function Scheduler() {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [planning, setPlanning] = useState(false);
  const [form, setForm] = useState({
    title: '',
    subject: 'Computer Science',
    date: new Date().toISOString().slice(0, 10),
    time: '18:00',
    duration_min: 40,
    session_type: 'Deep Work',
    priority: 'medium',
  });

  async function load() {
    setLoading(true);
    setError('');
    try {
      const res = await api.getSessions();
      setSessions(res.sessions || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleToggle(s) {
    try {
      const res = await api.updateSession(s.id, { completed: !s.completed });
      setSessions((prev) => prev.map((x) => (x.id === s.id ? res.session : x)));
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(id) {
    try {
      await api.deleteSession(id);
      setSessions((prev) => prev.filter((x) => x.id !== id));
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleCreate(e) {
    e.preventDefault();
    try {
      const res = await api.createSession(form);
      setSessions((prev) => [...prev, res.session].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)));
      setModalOpen(false);
      setForm({ ...form, title: '' });
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleAutoPlan() {
    setPlanning(true);
    setError('');
    setNotice('');
    try {
      const res = await api.autoPlan({ days: 3, daily_minutes: 60 });
      setSessions((prev) =>
        [...prev, ...(res.sessions || [])].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
      );
      setNotice(`Added ${res.sessions.length} study sessions tailored to your weak topics.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setPlanning(false);
    }
  }

  const grouped = sessions.reduce((acc, s) => {
    const key = s.date || 'Unscheduled';
    (acc[key] = acc[key] || []).push(s);
    return acc;
  }, {});
  const orderedDates = Object.keys(grouped).sort();

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <h1 className="page-title">Study Scheduler</h1>
          <p className="page-subtitle">Day-grouped study agenda weighted automatically toward your weakest topics.</p>
        </div>
        <div className="row">
          <button id="btn-auto-plan" className="btn btn-accent" onClick={handleAutoPlan} disabled={planning}>
            {planning ? <span className="spinner" /> : <Sparkles size={15} />}
            AI Auto-Plan
          </button>
          <button className="btn btn-primary" onClick={() => setModalOpen(true)}>
            <Plus size={15} /> Add Session
          </button>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {notice && <div className="alert alert-success">{notice}</div>}

      {loading ? (
        <div className="row"><span className="spinner" /> Loading schedule…</div>
      ) : orderedDates.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 40 }}>
          <p className="muted">No study sessions yet. Click <strong>AI Auto-Plan</strong> or <strong>Add Session</strong>.</p>
        </div>
      ) : (
        orderedDates.map((date) => (
          <div className="card" key={date}>
            <div className="row-between" style={{ marginBottom: 10 }}>
              <h3 className="serif" style={{ fontSize: 21, fontWeight: 500 }}>{date}</h3>
              <span className="mono subtle" style={{ fontSize: 12 }}>
                {grouped[date].reduce((sum, s) => sum + Number(s.duration_min || 0), 0)} min planned
              </span>
            </div>
            <div>
              {grouped[date].map((s) => (
                <div className="list-row" key={s.id} style={{ alignItems: 'center' }}>
                  <div className="row" style={{ gap: 12, flex: 1, minWidth: 0 }}>
                    <button
                      className="btn btn-ghost btn-sm"
                      aria-label="Toggle completed"
                      onClick={() => handleToggle(s)}
                      style={{ padding: 4 }}
                    >
                      {s.completed ? <CheckCircle2 size={20} color="#1E6B52" /> : <Circle size={20} color="#857E74" />}
                    </button>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: 14.5, textDecoration: s.completed ? 'line-through' : 'none', opacity: s.completed ? 0.6 : 1 }}>
                        {s.title}
                      </div>
                      <div className="subtle" style={{ fontSize: 12.5 }}>
                        {s.time} · {s.duration_min} min · {s.subject}
                      </div>
                    </div>
                  </div>
                  <div className="row">
                    <span className={`badge ${s.priority === 'high' ? 'badge-accent' : s.priority === 'low' ? '' : 'badge-amber'}`}>
                      {s.priority}
                    </span>
                    <span className="badge">{s.session_type}</span>
                    <button className="btn btn-ghost btn-sm" aria-label="Delete session" onClick={() => handleDelete(s.id)}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))
      )}

      {modalOpen && (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3 className="serif" style={{ fontSize: 24, fontWeight: 500, marginBottom: 14 }}>Schedule Study Session</h3>
            <form className="stack" style={{ gap: 13 }} onSubmit={handleCreate}>
              <div className="field">
                <label>Title</label>
                <input className="input" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Review Graph Algorithms" />
              </div>
              <div className="grid-2" style={{ gap: 12 }}>
                <div className="field">
                  <label>Subject</label>
                  <input className="input" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
                </div>
                <div className="field">
                  <label>Type</label>
                  <select className="select" value={form.session_type} onChange={(e) => setForm({ ...form, session_type: e.target.value })}>
                    <option>Deep Work</option>
                    <option>Flashcards</option>
                    <option>Quiz Drill</option>
                    <option>Summary Review</option>
                  </select>
                </div>
              </div>
              <div className="grid-3" style={{ gap: 10 }}>
                <div className="field">
                  <label>Date</label>
                  <input className="input" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
                </div>
                <div className="field">
                  <label>Time</label>
                  <input className="input" type="time" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} />
                </div>
                <div className="field">
                  <label>Minutes</label>
                  <input className="input" type="number" min="10" max="240" value={form.duration_min} onChange={(e) => setForm({ ...form, duration_min: Number(e.target.value) })} />
                </div>
              </div>
              <div className="row" style={{ justifyContent: 'flex-end', marginTop: 6 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Add Session</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
