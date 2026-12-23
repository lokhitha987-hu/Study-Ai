import React, { useEffect, useState } from 'react';
import { Sparkles, CheckCircle2, XCircle, ArrowLeft, Play } from 'lucide-react';
import { api } from '../api.js';

export default function Quizzes() {
  const [quizzes, setQuizzes] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [activeQuiz, setActiveQuiz] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [topic, setTopic] = useState('');
  const [subject, setSubject] = useState('Biology');
  const [difficulty, setDifficulty] = useState('medium');
  const [count, setCount] = useState(4);
  const [generating, setGenerating] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function load() {
    setLoading(true);
    setError('');
    try {
      const res = await api.getQuizzes();
      setQuizzes(res.quizzes || []);
      setAttempts(res.attempts || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function startQuiz(quiz) {
    setActiveQuiz(quiz);
    setAnswers(new Array((quiz.questions || []).length).fill(null));
    setResult(null);
    setError('');
  }

  async function handleGenerate(e) {
    e.preventDefault();
    setGenerating(true);
    setError('');
    setNotice('');
    try {
      const res = await api.generateQuiz({
        title: `${topic} Adaptive Quiz`,
        topic,
        subject,
        difficulty,
        count,
      });
      setQuizzes((prev) => [res.quiz, ...prev]);
      setTopic('');
      setNotice(`Generated "${res.quiz.title}" — ready to begin.`);
      startQuiz(res.quiz);
    } catch (err) {
      setError(err.message);
    } finally {
      setGenerating(false);
    }
  }

  async function handleSubmit() {
    if (!activeQuiz) return;
    setSubmitting(true);
    setError('');
    try {
      const res = await api.submitQuiz(activeQuiz.id, answers);
      setResult(res);
      setAttempts((prev) => [res.attempt, ...prev]);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (activeQuiz) {
    const qs = activeQuiz.questions || [];
    const answeredCount = answers.filter((a) => a !== null).length;

    return (
      <div className="stack">
        <div className="row-between">
          <button className="btn btn-secondary btn-sm" onClick={() => { setActiveQuiz(null); setResult(null); }}>
            <ArrowLeft size={14} /> Back to Quizzes
          </button>
          <span className="badge">{activeQuiz.subject} · {activeQuiz.difficulty}</span>
        </div>

        <div>
          <h1 className="page-title">{activeQuiz.title}</h1>
          <p className="page-subtitle">
            {result ? `Score: ${result.attempt.score}/${result.attempt.total} (${result.attempt.accuracy}%)` : `${answeredCount} of ${qs.length} answered`}
          </p>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        {result ? (
          <div className="stack">
            <div className="card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
              <div>
                <div className="kpi-label">Attempt Graded</div>
                <div className="kpi-value">{result.attempt.accuracy}%</div>
                <div className="muted" style={{ fontSize: 13.5 }}>
                  You answered {result.attempt.score} out of {result.attempt.total} correctly. Analytics updated.
                </div>
              </div>
              <button className="btn btn-primary" onClick={() => startQuiz(activeQuiz)}>Retake Quiz</button>
            </div>

            {result.results.map((r, i) => (
              <div className="card" key={r.question_id || i}>
                <div className="row" style={{ gap: 8, marginBottom: 8 }}>
                  {r.is_correct ? <CheckCircle2 size={18} color="#1E6B52" /> : <XCircle size={18} color="#B91C1C" />}
                  <strong style={{ fontSize: 15 }}>Q{i + 1}. {r.question}</strong>
                </div>
                <div className="stack" style={{ gap: 6, marginTop: 10 }}>
                  {r.options.map((opt, idx) => {
                    const isCorrect = idx === r.correct_index;
                    const isChosen = idx === r.chosen_index;
                    let bg = '#FCFBF8';
                    let border = '#E4DDD0';
                    if (isCorrect) { bg = '#E8F3EE'; border = '#1E6B52'; }
                    else if (isChosen && !isCorrect) { bg = '#FDECEC'; border = '#B91C1C'; }
                    return (
                      <div key={idx} style={{ padding: '9px 13px', borderRadius: 8, background: bg, border: `1px solid ${border}`, fontSize: 13.5 }}>
                        {opt} {isCorrect ? ' · Correct' : isChosen ? ' · Your choice' : ''}
                      </div>
                    );
                  })}
                </div>
                <p className="muted" style={{ fontSize: 13, marginTop: 12 }}>
                  <strong>Explanation:</strong> {r.explanation}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <div className="stack">
            {qs.map((q, qIdx) => (
              <div className="card" key={q.id || qIdx}>
                <div style={{ fontWeight: 600, fontSize: 15.5, marginBottom: 14 }}>
                  Q{qIdx + 1}. {q.question}
                </div>
                <div className="stack" style={{ gap: 8 }}>
                  {q.options.map((opt, oIdx) => (
                    <button
                      key={oIdx}
                      type="button"
                      className={`quiz-option ${answers[qIdx] === oIdx ? 'selected' : ''}`}
                      onClick={() => setAnswers((prev) => prev.map((v, i) => (i === qIdx ? oIdx : v)))}
                    >
                      <span className="mono" style={{ fontSize: 12, opacity: 0.75 }}>{String.fromCharCode(65 + oIdx)}.</span>
                      <span>{opt}</span>
                    </button>
                  ))}
                </div>
              </div>
            ))}

            <div>
              <button
                id="btn-submit-quiz"
                className="btn btn-primary"
                disabled={submitting || answeredCount < qs.length}
                onClick={handleSubmit}
              >
                {submitting ? <span className="spinner" /> : null}
                Submit Quiz &amp; View Explanations
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <h1 className="page-title">Adaptive Quizzes</h1>
          <p className="page-subtitle">Generate topic-specific MCQ drills and feed scores directly into mastery analytics.</p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {notice && <div className="alert alert-success">{notice}</div>}

      <div className="card">
        <div className="card-title">Generate New Quiz</div>
        <div className="card-sub">Target any weak topic or upcoming exam chapter</div>
        <form className="row" style={{ alignItems: 'flex-end', gap: 12 }} onSubmit={handleGenerate}>
          <div className="field" style={{ flex: 2, minWidth: 200 }}>
            <label htmlFor="quiz-topic">Topic</label>
            <input id="quiz-topic" className="input" placeholder="e.g. Oxidative Phosphorylation" value={topic} onChange={(e) => setTopic(e.target.value)} required />
          </div>
          <div className="field" style={{ flex: 1, minWidth: 140 }}>
            <label htmlFor="quiz-subject">Subject</label>
            <input id="quiz-subject" className="input" value={subject} onChange={(e) => setSubject(e.target.value)} />
          </div>
          <div className="field" style={{ width: 130 }}>
            <label htmlFor="quiz-diff">Difficulty</label>
            <select id="quiz-diff" className="select" value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </div>
          <div className="field" style={{ width: 100 }}>
            <label htmlFor="quiz-count">Questions</label>
            <select id="quiz-count" className="select" value={count} onChange={(e) => setCount(Number(e.target.value))}>
              <option value={3}>3</option>
              <option value={4}>4</option>
              <option value={6}>6</option>
            </select>
          </div>
          <button type="submit" className="btn btn-primary" disabled={generating} style={{ height: 42 }}>
            {generating ? <span className="spinner" /> : <Sparkles size={14} />}
            Generate
          </button>
        </form>
      </div>

      {loading ? (
        <div className="row"><span className="spinner" /> Loading quizzes…</div>
      ) : (
        <div className="grid-2">
          <div className="card">
            <div className="card-title">Available Quizzes</div>
            <div className="card-sub">Click any checkpoint to begin</div>
            <div>
              {quizzes.map((q) => (
                <div className="list-row" key={q.id}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 14.5 }}>{q.title}</div>
                    <div className="row" style={{ gap: 6, marginTop: 4 }}>
                      <span className="badge">{q.subject}</span>
                      <span className="badge">{q.difficulty}</span>
                      <span className="subtle mono" style={{ fontSize: 12 }}>{q.questions?.length || 0} Qs</span>
                    </div>
                  </div>
                  <button className="btn btn-secondary btn-sm" onClick={() => startQuiz(q)}>
                    <Play size={13} /> Start
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <div className="card-title">Attempt History</div>
            <div className="card-sub">Recorded checkpoint accuracy</div>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Quiz</th>
                    <th>Score</th>
                    <th>Accuracy</th>
                  </tr>
                </thead>
                <tbody>
                  {attempts.map((a) => (
                    <tr key={a.id}>
                      <td>
                        <div style={{ fontWeight: 600 }}>{a.quiz_title}</div>
                        <div className="subtle" style={{ fontSize: 12 }}>{(a.completed_at || '').slice(0, 10)}</div>
                      </td>
                      <td className="mono">{a.score}/{a.total}</td>
                      <td>
                        <span className={`badge ${a.accuracy < 60 ? 'badge-accent' : a.accuracy < 80 ? 'badge-amber' : 'badge-sage'}`}>
                          {a.accuracy}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
