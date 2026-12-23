import React, { useState } from 'react';
import { BookOpen, Sparkles, Layers, BarChart3, Calendar, ArrowRight } from 'lucide-react';
import { signInWithPopup } from 'firebase/auth';
import { api, setStoredToken } from '../api.js';
import { auth, googleProvider, isFirebaseConfigured } from '../firebase.js';

export default function AuthPage({ onAuthSuccess }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res =
        mode === 'register'
          ? await api.register({ name, email, password })
          : await api.login({ email, password });
      setStoredToken(res.token);
      onAuthSuccess(res.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleSignIn() {
    setError('');
    if (!isFirebaseConfigured()) {
      setError('Firebase Google Sign-In is not configured. Add the VITE_FIREBASE_* values to frontend/.env.');
      return;
    }
    setLoading(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const idToken = await result.user.getIdToken();
      const res = await api.googleLogin({ idToken });
      setStoredToken(res.token);
      onAuthSuccess(res.user);
    } catch (err) {
      setError(err.code === 'auth/popup-closed-by-user' ? 'Google sign-in was cancelled.' : (err.message || 'Google sign-in failed.'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">
      <section className="auth-editorial">
        <div>
          <div className="row" style={{ gap: 10 }}>
            <div className="brand-mark" style={{ background: '#F6F3EC', color: '#1C1917' }}>
              <BookOpen size={18} />
            </div>
            <span className="serif" style={{ fontSize: 22, fontWeight: 500 }}>Study AI</span>
          </div>

          <h1 className="auth-headline">
            Turn dense notes into lasting mastery.
          </h1>
          <p style={{ marginTop: 18, maxWidth: 460, color: 'rgba(246, 243, 236, 0.78)', fontSize: 15.5, lineHeight: 1.65 }}>
            A calm, high-signal academic workspace combining intelligent note synthesis, SM-2 spaced repetition flashcards,
            adaptive quizzes, weak-topic diagnostics, and intelligent study scheduling.
          </p>

          <div className="auth-features">
            <div>
              <Sparkles size={18} color="#FDBA74" />
              <div style={{ fontWeight: 600, marginTop: 8, fontSize: 14 }}>Smart Summaries</div>
              <div style={{ fontSize: 12.5, color: 'rgba(246,243,236,0.68)', marginTop: 3 }}>
                Upload PDFs or paste notes for structured takeaways and key terms.
              </div>
            </div>
            <div>
              <Layers size={18} color="#86EFAC" />
              <div style={{ fontWeight: 600, marginTop: 8, fontSize: 14 }}>SM-2 Flashcards</div>
              <div style={{ fontSize: 12.5, color: 'rgba(246,243,236,0.68)', marginTop: 3 }}>
                3D flip cards with optimal review intervals and keyboard controls.
              </div>
            </div>
            <div>
              <BarChart3 size={18} color="#93C5FD" />
              <div style={{ fontWeight: 600, marginTop: 8, fontSize: 14 }}>Weak-Topic Analytics</div>
              <div style={{ fontSize: 12.5, color: 'rgba(246,243,236,0.68)', marginTop: 3 }}>
                Mastery blends quiz accuracy (72%) and flashcard confidence (28%).
              </div>
            </div>
            <div>
              <Calendar size={18} color="#FCA5A5" />
              <div style={{ fontWeight: 600, marginTop: 8, fontSize: 14 }}>AI Study Scheduler</div>
              <div style={{ fontSize: 12.5, color: 'rgba(246,243,236,0.68)', marginTop: 3 }}>
                Auto-plan focused sessions weighted toward your weakest subjects.
              </div>
            </div>
          </div>
        </div>

        <div className="row" style={{ fontSize: 12.5, color: 'rgba(246,243,236,0.65)', justifyContent: 'space-between' }}>
          <span>Personal Learning Studio</span>
          <span>StudyAI Pro</span>
        </div>
      </section>

      <section className="auth-form-side">
        <div className="auth-box">
          <div style={{ marginBottom: 20 }}>
            <h2 className="serif" style={{ fontSize: 28, fontWeight: 500 }}>
              {mode === 'login' ? 'Welcome back' : 'Create your account'}
            </h2>
            <p className="muted" style={{ fontSize: 13.5, marginTop: 4 }}>
              {mode === 'login'
                ? 'Sign in to access your decks, quizzes, and study plan.'
                : 'Start with curated sample notes across CS, Biology, and Economics.'}
            </p>
          </div>

          <div className="segmented" role="tablist">
            <button
              id="tab-login"
              type="button"
              className={mode === 'login' ? 'active' : ''}
              onClick={() => { setMode('login'); setError(''); }}
            >
              Sign In
            </button>
            <button
              id="tab-register"
              type="button"
              className={mode === 'register' ? 'active' : ''}
              onClick={() => { setMode('register'); setError(''); }}
            >
              Create Account
            </button>
          </div>

          {error && (
            <div className="alert alert-error" style={{ marginBottom: 14 }} role="alert">
              {error}
            </div>
          )}

          <button
            id="btn-google-signin"
            type="button"
            className="google-btn"
            onClick={handleGoogleSignIn}
            disabled={loading}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z" />
              <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z" />
              <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z" />
              <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z" />
            </svg>
            Continue with Google
          </button>

          <div className="divider">or with email</div>

          <form className="stack" style={{ gap: 14 }} onSubmit={handleSubmit}>
            {mode === 'register' && (
              <div className="field">
                <label htmlFor="auth-name">Full Name</label>
                <input
                  id="auth-name"
                  className="input"
                  type="text"
                  placeholder="Alex Rivera"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
            )}

            <div className="field">
              <label htmlFor="auth-email">Email / Gmail</label>
              <input
                id="auth-email"
                className="input"
                type="email"
                placeholder="you@gmail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="auth-password">Password</label>
              <input
                id="auth-password"
                className="input"
                type="password"
                placeholder={mode === 'register' ? 'At least 6 characters' : 'Enter password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
              />
            </div>

            <button
              id="btn-auth-submit"
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%', padding: '11px 16px', marginTop: 4 }}
              disabled={loading}
            >
              {loading ? <span className="spinner" /> : (
                <>
                  {mode === 'login' ? 'Sign In' : 'Create Account'}
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>
        </div>
      </section>

    </div>
  );
}
