import React, { useEffect, useState, useCallback } from 'react';
import { Plus, ArrowLeft, RotateCcw, Sparkles, CheckCircle2, Trash2 } from 'lucide-react';
import { api } from '../api.js';

export default function Flashcards() {
  const [decks, setDecks] = useState([]);
  const [activeDeck, setActiveDeck] = useState(null);
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [sessionDone, setSessionDone] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [genTopic, setGenTopic] = useState('');
  const [genSubject, setGenSubject] = useState('Computer Science');
  const [genNotes, setGenNotes] = useState('');
  const [genCount, setGenCount] = useState(5);
  const [generating, setGenerating] = useState(false);
  const [ratingBusy, setRatingBusy] = useState(false);
  const [notice, setNotice] = useState('');

  async function loadDecks() {
    setLoading(true);
    setError('');
    try {
      const res = await api.getDecks();
      setDecks(res.decks || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDecks();
  }, []);

  async function openDeck(deck) {
    setError('');
    // Preloaded cards open instantaneously; refresh in background for latest SM-2 intervals
    setActiveDeck(deck);
    setCardIdx(0);
    setFlipped(false);
    setSessionDone(false);
    try {
      const res = await api.getDeck(deck.id);
      if (res.deck) setActiveDeck(res.deck);
    } catch (err) {
      setError(err.message);
    }
  }

  const handleRate = useCallback(async (rating) => {
    if (!activeDeck || ratingBusy) return;
    const cards = activeDeck.cards || [];
    const current = cards[cardIdx];
    if (!current) return;
    setRatingBusy(true);
    setError('');
    try {
      const res = await api.reviewCard(activeDeck.id, current.id, rating);
      setDecks((prev) => prev.map((d) => (d.id === res.deck.id ? res.deck : d)));
      setFlipped(false);
      if (cardIdx + 1 >= cards.length) {
        setSessionDone(true);
        setActiveDeck(res.deck);
      } else {
        setCardIdx((i) => i + 1);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setRatingBusy(false);
    }
  }, [activeDeck, cardIdx, ratingBusy]);

  useEffect(() => {
    if (!activeDeck || sessionDone) return;
    function onKey(e) {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if (e.code === 'Space') {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (flipped && ['Digit1', 'Digit2', 'Digit3', 'Digit4'].includes(e.code)) {
        const rating = Number(e.code.replace('Digit', ''));
        handleRate(rating);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeDeck, flipped, sessionDone, handleRate]);

  async function handleGenerate(e) {
    e.preventDefault();
    setGenerating(true);
    setError('');
    setNotice('');
    try {
      const res = await api.generateDeck({
        title: `${genTopic} Deck`,
        topic: genTopic,
        subject: genSubject,
        source_text: genNotes,
        count: genCount,
      });
      setDecks((prev) => [res.deck, ...prev]);
      setModalOpen(false);
      setGenTopic('');
      setGenNotes('');
      setNotice(`Generated "${res.deck.title}" and added it to your decks.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setGenerating(false);
    }
  }

  async function handleDeleteDeck(e, id) {
    e.stopPropagation();
    try {
      await api.deleteDeck(id);
      setDecks((prev) => prev.filter((d) => d.id !== id));
    } catch (err) {
      setError(err.message);
    }
  }

  if (activeDeck) {
    const cards = activeDeck.cards || [];
    const current = cards[cardIdx];

    return (
      <div className="stack">
        <div className="row-between">
          <button className="btn btn-secondary btn-sm" onClick={() => setActiveDeck(null)}>
            <ArrowLeft size={14} /> Back to Decks
          </button>
          <div className="row">
            <span className="badge">{activeDeck.subject}</span>
            <span className="badge badge-accent">{activeDeck.due_count} due</span>
            <span className="mono muted" style={{ fontSize: 12.5 }}>
              {Math.min(cardIdx + 1, cards.length)} / {cards.length}
            </span>
          </div>
        </div>

        <div style={{ textAlign: 'center', marginTop: 4 }}>
          <h1 className="page-title" style={{ fontSize: 28 }}>{activeDeck.title}</h1>
          <p className="page-subtitle">Press <span className="mono">Space</span> to flip · Rate <span className="mono">1–4</span> for SM-2 scheduling</p>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        {sessionDone || !current ? (
          <div className="card" style={{ maxWidth: 520, margin: '20px auto', textAlign: 'center', padding: 40 }}>
            <CheckCircle2 size={42} color="#1E6B52" style={{ marginBottom: 12 }} />
            <h2 className="serif" style={{ fontSize: 26, fontWeight: 500 }}>Session Complete</h2>
            <p className="muted" style={{ marginTop: 6, marginBottom: 22 }}>
              Every card's next review interval and ease factor has been updated using SM-2.
            </p>
            <div className="row" style={{ justifyContent: 'center' }}>
              <button className="btn btn-secondary" onClick={() => { setCardIdx(0); setFlipped(false); setSessionDone(false); }}>
                <RotateCcw size={14} /> Study Again
              </button>
              <button className="btn btn-primary" onClick={() => setActiveDeck(null)}>
                All Decks
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="flip-scene">
              <div
                id="flashcard-flip"
                className={`flip-card ${flipped ? 'flipped' : ''}`}
                onClick={() => setFlipped((f) => !f)}
              >
                <div className="flip-face front">
                  <div className="row-between">
                    <span className="badge">Question</span>
                    <span className="mono subtle" style={{ fontSize: 12 }}>
                      EF {current.ease ?? 2.5} · {current.interval ?? 0}d interval
                    </span>
                  </div>
                  <div className="flip-prompt">{current.front}</div>
                  <div className="subtle" style={{ textAlign: 'center', fontSize: 12.5 }}>
                    {current.hint ? `Hint: ${current.hint} · ` : ''}Click or press Space to reveal answer
                  </div>
                </div>
                <div className="flip-face back">
                  <div className="row-between">
                    <span className="badge badge-sage">Answer</span>
                    <span className="mono subtle" style={{ fontSize: 12 }}>Due {current.due_date}</span>
                  </div>
                  <div className="flip-prompt" style={{ fontFamily: 'var(--font-sans)', fontSize: 19, fontWeight: 500 }}>
                    {current.back}
                  </div>
                  <div className="subtle" style={{ textAlign: 'center', fontSize: 12.5 }}>
                    How well did you recall this?
                  </div>
                </div>
              </div>
            </div>

            {flipped && (
              <div className="rating-bar">
                <button id="rate-again" className="rating-btn again" disabled={ratingBusy} onClick={() => handleRate(1)}>
                  <strong>Again</strong>
                  <span className="mono subtle" style={{ fontSize: 11.5 }}>[1] · 1d</span>
                </button>
                <button id="rate-hard" className="rating-btn hard" disabled={ratingBusy} onClick={() => handleRate(2)}>
                  <strong>Hard</strong>
                  <span className="mono subtle" style={{ fontSize: 11.5 }}>[2] · Soon</span>
                </button>
                <button id="rate-good" className="rating-btn good" disabled={ratingBusy} onClick={() => handleRate(3)}>
                  <strong>Good</strong>
                  <span className="mono subtle" style={{ fontSize: 11.5 }}>[3] · Optimal</span>
                </button>
                <button id="rate-easy" className="rating-btn easy" disabled={ratingBusy} onClick={() => handleRate(4)}>
                  <strong>Easy</strong>
                  <span className="mono subtle" style={{ fontSize: 11.5 }}>[4] · Longer</span>
                </button>
              </div>
            )}
          </>
        )}
      </div>
    );
  }

  return (
    <div className="stack">
      <div className="page-header">
        <div>
          <h1 className="page-title">Flashcard Decks</h1>
          <p className="page-subtitle">Active-recall study powered by SM-2 spaced repetition intervals.</p>
        </div>
        <button id="btn-new-deck" className="btn btn-primary" onClick={() => setModalOpen(true)}>
          <Plus size={15} /> AI Generate Deck
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {notice && <div className="alert alert-success">{notice}</div>}

      {loading ? (
        <div className="row"><span className="spinner" /> Loading decks…</div>
      ) : (
        <div className="grid-3">
          {decks.map((d) => (
            <div key={d.id} className="deck-card" onClick={() => openDeck(d)}>
              <div className="row-between">
                <span className="badge">{d.subject}</span>
                <button
                  className="btn btn-ghost btn-sm"
                  aria-label="Delete deck"
                  onClick={(e) => handleDeleteDeck(e, d.id)}
                >
                  <Trash2 size={14} />
                </button>
              </div>
              <div>
                <h3 className="serif" style={{ fontSize: 21, fontWeight: 500, lineHeight: 1.25 }}>{d.title}</h3>
                <p className="muted" style={{ fontSize: 13, marginTop: 6 }}>{d.description}</p>
              </div>
              <div className="row-between" style={{ marginTop: 'auto', paddingTop: 10, borderTop: '1px solid #E4DDD0' }}>
                <span className="mono subtle" style={{ fontSize: 12 }}>{d.card_count} cards</span>
                <span className={`badge ${d.due_count > 0 ? 'badge-accent' : 'badge-sage'}`}>
                  {d.due_count > 0 ? `${d.due_count} due` : 'Caught up'}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3 className="serif" style={{ fontSize: 24, fontWeight: 500, marginBottom: 6 }}>
              Generate Flashcard Deck
            </h3>
            <p className="muted" style={{ fontSize: 13.5, marginBottom: 16 }}>
              StudyAI will craft active-recall cards ready for SM-2 review.
            </p>
            <form className="stack" style={{ gap: 13 }} onSubmit={handleGenerate}>
              <div className="field">
                <label htmlFor="deck-topic">Topic</label>
                <input id="deck-topic" className="input" placeholder="e.g. Operating System Deadlocks" value={genTopic} onChange={(e) => setGenTopic(e.target.value)} required />
              </div>
              <div className="grid-2" style={{ gap: 12 }}>
                <div className="field">
                  <label htmlFor="deck-subject">Subject</label>
                  <input id="deck-subject" className="input" value={genSubject} onChange={(e) => setGenSubject(e.target.value)} />
                </div>
                <div className="field">
                  <label htmlFor="deck-count">Card Count</label>
                  <select id="deck-count" className="select" value={genCount} onChange={(e) => setGenCount(Number(e.target.value))}>
                    <option value={4}>4 cards</option>
                    <option value={5}>5 cards</option>
                    <option value={8}>8 cards</option>
                  </select>
                </div>
              </div>
              <div className="field">
                <label htmlFor="deck-notes">Optional Context / Notes</label>
                <textarea id="deck-notes" className="textarea" style={{ minHeight: 90 }} value={genNotes} onChange={(e) => setGenNotes(e.target.value)} placeholder="Paste key definitions or leave blank to generate from the topic name…" />
              </div>
              <div className="row" style={{ justifyContent: 'flex-end', marginTop: 4 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={generating}>
                  {generating ? <span className="spinner" /> : <Sparkles size={14} />}
                  {generating ? 'Generating…' : 'Create Deck'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
