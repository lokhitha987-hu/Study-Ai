import React, { useEffect, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { api } from '../api.js';

export default function Analytics() {
  const [data, setData] = useState(null);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const res = await api.getAnalytics();
        if (active) setData(res);
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, []);

  if (loading) return <div className="row"><span className="spinner" /> Loading analytics…</div>;
  if (error) return <div className="alert alert-error">{error}</div>;

  const filteredTopics = data.topics.filter((t) => (filter === 'all' ? true : t.status === filter));

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <h1 className="page-title">Mastery Analytics</h1>
          <p className="page-subtitle">Topic mastery combines 72% quiz accuracy and 28% SM-2 flashcard confidence.</p>
        </div>
      </div>

      <div className="grid-asym">
        <div className="card">
          <div className="card-title">Topic Mastery &amp; Weak-Topic Threshold</div>
          <div className="card-sub">Dashed vertical line marks the 60% weak-topic priority threshold</div>
          <div style={{ width: '100%', height: Math.max(250, data.topics.length * 52) }}>
            <ResponsiveContainer>
              <BarChart
                data={data.topics}
                layout="vertical"
                margin={{ top: 8, right: 26, left: 10, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E4DDD0" horizontal={false} />
                <XAxis type="number" domain={[0, 100]} unit="%" tick={{ fill: '#857E74', fontSize: 12 }} />
                {/* Wide YAxis prevents long names like "Oxidative Phosphorylation" from truncating */}
                <YAxis
                  type="category"
                  dataKey="topic"
                  width={185}
                  tick={{ fill: '#1C1917', fontSize: 12.5 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(val) => [`${val}%`, 'Mastery']}
                  contentStyle={{ background: '#FFFFFF', border: '1px solid #D2C8B6', borderRadius: 8, fontSize: 13 }}
                />
                <ReferenceLine x={60} stroke="#C2410C" strokeDasharray="4 4" label={{ value: '60%', position: 'top', fill: '#C2410C', fontSize: 11 }} />
                <Bar dataKey="mastery" radius={[0, 6, 6, 0]} barSize={24}>
                  {data.topics.map((t, idx) => (
                    <Cell key={idx} fill={t.mastery < 60 ? '#C2410C' : t.mastery < 80 ? '#B45309' : '#1E6B52'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="stack">
          <div className="card">
            <div className="card-title">7-Day Study Minutes</div>
            <div className="card-sub">Total {data.kpis.study_minutes_7d} min · {data.kpis.streak_days}-day streak</div>
            <div style={{ width: '100%', height: 190 }}>
              <ResponsiveContainer>
                <BarChart data={data.weekly_minutes} margin={{ top: 6, right: 8, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E4DDD0" vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: '#57534E', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#857E74', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Tooltip formatter={(val) => [`${val} min`, 'Studied']} contentStyle={{ background: '#FFFFFF', border: '1px solid #D2C8B6', borderRadius: 8, fontSize: 13 }} />
                  <Bar dataKey="minutes" fill="#1C1917" radius={[5, 5, 0, 0]} barSize={22} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card">
            <div className="card-title">Subject Breakdown</div>
            <div className="stack" style={{ gap: 12, marginTop: 12 }}>
              {data.subject_breakdown.map((s) => (
                <div key={s.subject}>
                  <div className="row-between" style={{ marginBottom: 5 }}>
                    <span style={{ fontWeight: 600, fontSize: 13.5 }}>{s.subject}</span>
                    <span className="mono" style={{ fontSize: 12.5 }}>{s.mastery}%</span>
                  </div>
                  <div className="progress-track">
                    <div
                      className={`progress-fill ${s.mastery < 60 ? 'weak' : s.mastery < 80 ? 'mid' : ''}`}
                      style={{ width: `${s.mastery}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="row-between" style={{ marginBottom: 14 }}>
          <div>
            <div className="card-title">Topic Diagnostics</div>
            <div className="card-sub" style={{ marginBottom: 0 }}>Filter by mastery band to target reviews</div>
          </div>
          <div className="row" style={{ gap: 6 }}>
            {['all', 'weak', 'developing', 'strong'].map((f) => (
              <button
                key={f}
                className={`btn btn-sm ${filter === f ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setFilter(f)}
              >
                {f.charAt(0).toUpperCase() + f.slice(1)}
              </button>
            ))}
          </div>
        </div>

        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Topic</th>
                <th>Subject</th>
                <th>Quiz Accuracy</th>
                <th>Card Confidence</th>
                <th>Due Cards</th>
                <th>Mastery</th>
              </tr>
            </thead>
            <tbody>
              {filteredTopics.map((t) => (
                <tr key={t.topic}>
                  <td style={{ fontWeight: 600 }}>{t.topic}</td>
                  <td className="muted">{t.subject}</td>
                  <td className="mono">{t.quiz_accuracy !== null ? `${t.quiz_accuracy}%` : '—'}</td>
                  <td className="mono">{t.flashcard_confidence !== null ? `${t.flashcard_confidence}%` : '—'}</td>
                  <td className="mono">{t.due_cards}</td>
                  <td>
                    <span className={`badge ${t.status === 'weak' ? 'badge-accent' : t.status === 'developing' ? 'badge-amber' : 'badge-sage'}`}>
                      {t.mastery}% · {t.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
