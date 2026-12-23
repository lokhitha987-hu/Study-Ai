import React, { useEffect, useState } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { ArrowRight, AlertTriangle, Calendar, Layers, Sparkles } from 'lucide-react';
import { api } from '../api.js';

export default function Dashboard({ user, onNavigate }) {
  const [analytics, setAnalytics] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const [a, s] = await Promise.all([api.getAnalytics(), api.getSessions()]);
        if (!active) return;
        setAnalytics(a);
        setSessions((s.sessions || []).filter((x) => !x.completed).slice(0, 4));
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, []);

  if (loading) {
    return (
      <div className="row" style={{ padding: 40, justifyContent: 'center' }}>
        <span className="spinner" /> Loading dashboard…
      </div>
    );
  }

  if (error) {
    return <div className="alert alert-error">{error}</div>;
  }

  const k = analytics.kpis;
  const firstName = (user?.name || 'Student').split(' ')[0];

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <h1 className="page-title">Good to see you, {firstName}</h1>
          <p className="page-subtitle">
            {k.due_cards} flashcard{k.due_cards === 1 ? '' : 's'} due today · {k.weak_topic_count} priority weak topic{k.weak_topic_count === 1 ? '' : 's'}
          </p>
        </div>
        <div className="row">
          <button className="btn btn-secondary" onClick={() => onNavigate('summaries')}>
            <Sparkles size={15} /> Summarize Notes
          </button>
          <button className="btn btn-primary" onClick={() => onNavigate('flashcards')}>
            <Layers size={15} /> Study Flashcards
          </button>
        </div>
      </div>

      <div className="grid-4">
        <div className="kpi-card">
          <div className="kpi-label">Overall Mastery</div>
          <div className="kpi-value">{k.overall_mastery}%</div>
          <div className="kpi-meta">72% quiz · 28% recall</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Quiz Accuracy</div>
          <div className="kpi-value">{k.quiz_accuracy}%</div>
          <div className="kpi-meta">Across all attempts</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Due Flashcards</div>
          <div className="kpi-value">{k.due_cards}</div>
          <div className="kpi-meta">of {k.total_cards} total cards</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">7-Day Study Time</div>
          <div className="kpi-value">{k.study_minutes_7d}<span style={{ fontSize: 16, marginLeft: 3 }}>m</span></div>
          <div className="kpi-meta">{k.streak_days}-day active streak</div>
        </div>
      </div>

      <div className="grid-asym">
        <div className="card">
          <div className="card-title">Quiz Accuracy Trend</div>
          <div className="card-sub">Recent checkpoint performance over time</div>
          <div style={{ width: '100%', height: 240 }}>
            {analytics.quiz_trend.length > 0 ? (
              <ResponsiveContainer>
                <AreaChart data={analytics.quiz_trend} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id="accFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#1E6B52" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#1E6B52" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E4DDD0" vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: '#57534E', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fill: '#857E74', fontSize: 12 }} axisLine={false} tickLine={false} unit="%" />
                  <Tooltip
                    formatter={(val) => [`${val}%`, 'Accuracy']}
                    labelFormatter={(_, payload) => payload?.[0]?.payload?.full_title || ''}
                    contentStyle={{ background: '#FFFFFF', border: '1px solid #D2C8B6', borderRadius: 8, fontSize: 13 }}
                  />
                  <Area type="monotone" dataKey="accuracy" stroke="#1E6B52" strokeWidth={2.5} fill="url(#accFill)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="muted" style={{ paddingTop: 80, textAlign: 'center' }}>Complete a quiz to track trends.</div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="row-between" style={{ marginBottom: 4 }}>
            <div className="card-title">Priority Weak Topics</div>
            <button className="btn btn-ghost btn-sm" onClick={() => onNavigate('analytics')}>
              View all <ArrowRight size={13} />
            </button>
          </div>
          <div className="card-sub">Topics below the 60% mastery threshold</div>
          <div className="stack" style={{ gap: 14 }}>
            {(analytics.weak_topics.length ? analytics.weak_topics : analytics.topics.slice(0, 3)).map((t) => (
              <div key={t.topic}>
                <div className="row-between" style={{ marginBottom: 6 }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 13.5 }}>{t.topic}</div>
                    <div className="subtle" style={{ fontSize: 12 }}>{t.subject} · {t.due_cards} due</div>
                  </div>
                  <span className={`badge ${t.mastery < 60 ? 'badge-accent' : t.mastery < 80 ? 'badge-amber' : 'badge-sage'}`}>
                    {t.mastery}%
                  </span>
                </div>
                <div className="progress-track">
                  <div
                    className={`progress-fill ${t.mastery < 60 ? 'weak' : t.mastery < 80 ? 'mid' : ''}`}
                    style={{ width: `${Math.min(100, t.mastery)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-title">Recommended Next Actions</div>
          <div className="card-sub">Personalized from your recent recall and quiz data</div>
          <div>
            {analytics.recommendations.map((rec, i) => (
              <div className="list-row" key={i}>
                <div>
                  <div className="row" style={{ gap: 7, marginBottom: 3 }}>
                    {rec.priority === 'high' && <AlertTriangle size={14} color="#C2410C" />}
                    <span style={{ fontWeight: 600, fontSize: 14 }}>{rec.title}</span>
                  </div>
                  <p className="muted" style={{ fontSize: 13 }}>{rec.detail}</p>
                </div>
                <button className="btn btn-secondary btn-sm" onClick={() => onNavigate(rec.action)}>
                  Open
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="row-between" style={{ marginBottom: 4 }}>
            <div className="card-title">Upcoming Study Sessions</div>
            <button className="btn btn-ghost btn-sm" onClick={() => onNavigate('scheduler')}>
              <Calendar size={13} /> Scheduler
            </button>
          </div>
          <div className="card-sub">Scheduled deep-work blocks</div>
          {sessions.length === 0 ? (
            <p className="muted" style={{ fontSize: 13.5 }}>No upcoming sessions. Try AI Auto-Plan in the Scheduler.</p>
          ) : (
            sessions.map((s) => (
              <div className="list-row" key={s.id}>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>{s.title}</div>
                  <div className="subtle" style={{ fontSize: 12 }}>
                    {s.date} at {s.time} · {s.duration_min} min · {s.subject}
                  </div>
                </div>
                <span className={`badge ${s.priority === 'high' ? 'badge-accent' : 'badge-sage'}`}>
                  {s.session_type}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
