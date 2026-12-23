import React, { useEffect, useState } from 'react';
import { Sparkles, Upload, Layers, HelpCircle, Trash2 } from 'lucide-react';
import { api } from '../api.js';

export default function Summaries({ onNavigate }) {
  const [materials, setMaterials] = useState([]);
  const [selected, setSelected] = useState(null);
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('Computer Science');
  const [style, setStyle] = useState('exam_prep');
  const [content, setContent] = useState('');
  const [file, setFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [converting, setConverting] = useState('');
  const [message, setMessage] = useState(null);

  async function load() {
    try {
      const res = await api.getMaterials();
      setMaterials(res.materials || []);
      if (!selected && res.materials?.length) {
        setSelected(res.materials[0]);
      }
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleSummarize(e) {
    e.preventDefault();
    setSubmitting(true);
    setMessage(null);
    try {
      let res;
      if (file) {
        const fd = new FormData();
        fd.append('title', title);
        fd.append('subject', subject);
        fd.append('style', style);
        fd.append('content', content);
        fd.append('file', file);
        res = await api.summarizeNotes(fd);
      } else {
        res = await api.summarizeNotes({ title, subject, style, content });
      }
      setMaterials((prev) => [res.material, ...prev]);
      setSelected(res.material);
      setTitle('');
      setContent('');
      setFile(null);
      setMessage({
        type: 'success',
        text: 'Summary generated and saved to your library.',
      });
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConvert(target) {
    if (!selected) return;
    setConverting(target);
    setMessage(null);
    try {
      if (target === 'deck') {
        const res = await api.generateDeck({
          material_id: selected.id,
          title: `${selected.title} Cards`,
          subject: selected.subject,
          topic: selected.topic,
          count: 5,
        });
        setMessage({
          type: 'success',
          text: `Created flashcard deck "${res.deck.title}".`,
        });
      } else {
        const res = await api.generateQuiz({
          material_id: selected.id,
          title: `${selected.title} Quiz`,
          subject: selected.subject,
          topic: selected.topic,
          count: 4,
        });
        setMessage({
          type: 'success',
          text: `Created quiz "${res.quiz.title}".`,
        });
      }
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setConverting('');
    }
  }

  async function handleDelete(id) {
    try {
      await api.deleteMaterial(id);
      const next = materials.filter((m) => m.id !== id);
      setMaterials(next);
      if (selected?.id === id) setSelected(next[0] || null);
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    }
  }

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <h1 className="page-title">Smart Summaries</h1>
          <p className="page-subtitle">Paste lecture notes or upload PDF, TXT, or Markdown files for instant structured synthesis.</p>
        </div>
      </div>

      {message && (
        <div className={`alert ${message.type === 'error' ? 'alert-error' : 'alert-success'}`}>
          <span>{message.text}</span>
          {message.type === 'success' && message.text.includes('deck') && (
            <button className="btn btn-sm btn-secondary" style={{ marginLeft: 'auto' }} onClick={() => onNavigate('flashcards')}>
              Open Flashcards
            </button>
          )}
          {message.type === 'success' && message.text.includes('quiz') && (
            <button className="btn btn-sm btn-secondary" style={{ marginLeft: 'auto' }} onClick={() => onNavigate('quizzes')}>
              Open Quizzes
            </button>
          )}
        </div>
      )}

      <div className="grid-asym">
        <div className="card">
          <div className="card-title">Synthesize New Material</div>
          <div className="card-sub">Choose a summary style tailored to your study goal</div>
          <form className="stack" style={{ gap: 13 }} onSubmit={handleSummarize}>
            <div className="grid-2" style={{ gap: 12 }}>
              <div className="field">
                <label htmlFor="sum-title">Title</label>
                <input id="sum-title" className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Neural Networks Backprop" />
              </div>
              <div className="field">
                <label htmlFor="sum-subject">Subject</label>
                <input id="sum-subject" className="input" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Biology, CS, History…" />
              </div>
            </div>

            <div className="grid-2" style={{ gap: 12 }}>
              <div className="field">
                <label htmlFor="sum-style">Summary Style</label>
                <select id="sum-style" className="select" value={style} onChange={(e) => setStyle(e.target.value)}>
                  <option value="exam_prep">Exam Prep</option>
                  <option value="executive">Executive Overview</option>
                  <option value="bullet">Crisp Bullet Points</option>
                  <option value="detailed">Detailed Study Guide</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="sum-file">Upload PDF / TXT / MD (optional)</label>
                <label className="btn btn-secondary" style={{ justifyContent: 'flex-start', cursor: 'pointer', fontWeight: 500 }}>
                  <Upload size={14} />
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {file ? file.name : 'Choose file…'}
                  </span>
                  <input id="sum-file" type="file" accept=".pdf,.txt,.md" hidden onChange={(e) => setFile(e.target.files?.[0] || null)} />
                </label>
              </div>
            </div>

            <div className="field">
              <label htmlFor="sum-content">Paste Notes</label>
              <textarea
                id="sum-content"
                className="textarea"
                placeholder="Paste your lecture notes, textbook excerpt, or key points here…"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                required={!file}
              />
            </div>

            <div>
              <button id="btn-summarize" type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? <span className="spinner" /> : <Sparkles size={15} />}
                {submitting ? 'Summarizing with AI…' : 'Generate Summary'}
              </button>
            </div>
          </form>
        </div>

        <div className="card">
          <div className="card-title">Saved Notes Library</div>
          <div className="card-sub">{materials.length} material{materials.length === 1 ? '' : 's'}</div>
          <div className="stack" style={{ gap: 8 }}>
            {materials.map((m) => (
              <div
                key={m.id}
                onClick={() => setSelected(m)}
                style={{
                  padding: '12px 14px',
                  borderRadius: 10,
                  border: `1px solid ${selected?.id === m.id ? '#1C1917' : '#E4DDD0'}`,
                  background: selected?.id === m.id ? '#FCFBF8' : '#FFFFFF',
                  cursor: 'pointer',
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: 10,
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: 13.5 }}>{m.title}</div>
                  <div className="row" style={{ marginTop: 4, gap: 6 }}>
                    <span className="badge">{m.subject}</span>
                    <span className="badge">{m.source_type === 'pdf' ? 'PDF' : 'Study Guide'}</span>
                  </div>
                </div>
                <button
                  className="btn btn-ghost btn-sm"
                  aria-label="Delete material"
                  onClick={(e) => { e.stopPropagation(); handleDelete(m.id); }}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {selected && (
        <div className="card">
          <div className="row-between" style={{ marginBottom: 14 }}>
            <div>
              <div className="row" style={{ gap: 8 }}>
                <h2 className="serif" style={{ fontSize: 25, fontWeight: 500 }}>{selected.title}</h2>
                <span className="badge">{selected.subject}</span>
                <span className="badge badge-sage">
                  {(selected.style || 'study guide').replace('_', ' ')}
                </span>
              </div>
            </div>
            <div className="row">
              <button className="btn btn-secondary btn-sm" onClick={() => handleConvert('deck')} disabled={!!converting}>
                {converting === 'deck' ? <span className="spinner" /> : <Layers size={14} />}
                Convert to Flashcards
              </button>
              <button className="btn btn-primary btn-sm" onClick={() => handleConvert('quiz')} disabled={!!converting}>
                {converting === 'quiz' ? <span className="spinner" /> : <HelpCircle size={14} />}
                Generate Quiz
              </button>
            </div>
          </div>

          <p style={{ fontSize: 15, lineHeight: 1.68, marginBottom: 20 }}>{selected.summary?.overview}</p>

          <div className="grid-2">
            <div>
              <h4 style={{ fontSize: 13, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#857E74', marginBottom: 10 }}>
                Key Takeaways
              </h4>
              <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 7, fontSize: 14 }}>
                {(selected.summary?.takeaways || []).map((t, i) => (
                  <li key={i}>{t}</li>
                ))}
              </ul>
            </div>

            <div>
              <h4 style={{ fontSize: 13, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#857E74', marginBottom: 10 }}>
                Key Terms
              </h4>
              <div className="stack" style={{ gap: 8 }}>
                {(selected.summary?.key_terms || []).map((kt, i) => (
                  <div key={i} style={{ padding: '9px 12px', background: '#F6F3EC', borderRadius: 8, fontSize: 13.5 }}>
                    <strong>{kt.term}:</strong> <span className="muted">{kt.definition}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
