import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  FileText,
  Layers,
  HelpCircle,
  BarChart3,
  Calendar,
  Settings as SettingsIcon,
  LogOut,
  BookOpen,
  Menu,
  X,
} from 'lucide-react';
import { api, setStoredToken } from './api.js';
import AuthPage from './pages/AuthPage.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Summaries from './pages/Summaries.jsx';
import Flashcards from './pages/Flashcards.jsx';
import Quizzes from './pages/Quizzes.jsx';
import Analytics from './pages/Analytics.jsx';
import Scheduler from './pages/Scheduler.jsx';
import Settings from './pages/Settings.jsx';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'summaries', label: 'Summaries', icon: FileText },
  { id: 'flashcards', label: 'Flashcards', icon: Layers },
  { id: 'quizzes', label: 'Quizzes', icon: HelpCircle },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'scheduler', label: 'Scheduler', icon: Calendar },
  { id: 'settings', label: 'Settings', icon: SettingsIcon },
];

export default function App() {
  const [user, setUser] = useState(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [tab, setTab] = useState('dashboard');
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    let active = true;
    async function boot() {
      try {
        const res = await api.me();
        if (active && res.user) setUser(res.user);
      } catch {
        if (active) setUser(null);
      } finally {
        if (active) setCheckingAuth(false);
      }
    }
    boot();
    return () => { active = false; };
  }, []);

  function navigate(nextTab) {
    setTab(nextTab);
    setMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  async function handleLogout() {
    await api.logout().catch(() => {});
    setStoredToken('');
    setUser(null);
    setTab('dashboard');
  }

  if (checkingAuth) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', color: '#57534E' }}>
        <div className="row"><span className="spinner" /> Starting Study AI…</div>
      </div>
    );
  }

  if (!user) {
    return <AuthPage onAuthSuccess={(u) => { setUser(u); setTab('dashboard'); }} />;
  }

  const initials = (user.name || 'S')
    .split(/\s+/)
    .map((p) => p[0]?.toUpperCase())
    .slice(0, 2)
    .join('');

  return (
    <div>
      <header className="mobile-bar">
        <div className="row" style={{ gap: 9 }}>
          <div className="brand-mark" style={{ width: 30, height: 30 }}><BookOpen size={15} /></div>
          <span className="serif" style={{ fontSize: 18, fontWeight: 600 }}>Study AI</span>
        </div>
        <button className="btn btn-ghost btn-sm" onClick={() => setMenuOpen((v) => !v)} aria-label="Toggle menu">
          {menuOpen ? <X size={18} /> : <Menu size={18} />}
        </button>
      </header>

      <div className="app-shell">
        <aside className={`sidebar ${menuOpen ? 'open' : ''}`}>
          <div className="brand">
            <div className="brand-mark">
              <BookOpen size={18} />
            </div>
            <div>
              <div className="brand-title">Study AI</div>
              <div className="brand-sub">Learning Studio</div>
            </div>
          </div>

          <nav className="nav-list" aria-label="Main navigation">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  id={`nav-${item.id}`}
                  className={`nav-item ${tab === item.id ? 'active' : ''}`}
                  onClick={() => navigate(item.id)}
                >
                  <Icon size={17} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="sidebar-footer">
            <div className="pro-badge">
              <span className="pro-badge-dot" />
              <span>StudyAI Pro</span>
            </div>

            <div className="user-card">
              <div className="avatar">{initials}</div>
              <div className="user-meta">
                <div className="user-name">{user.name}</div>
                <div className="user-email">{user.email}</div>
              </div>
            </div>

            <button id="btn-logout" className="btn btn-secondary btn-sm" style={{ width: '100%' }} onClick={handleLogout}>
              <LogOut size={14} /> Log out
            </button>
          </div>
        </aside>

        <main className="main-area">
          {tab === 'dashboard' && <Dashboard user={user} onNavigate={navigate} />}
          {tab === 'summaries' && <Summaries onNavigate={navigate} />}
          {tab === 'flashcards' && <Flashcards />}
          {tab === 'quizzes' && <Quizzes />}
          {tab === 'analytics' && <Analytics />}
          {tab === 'scheduler' && <Scheduler />}
          {tab === 'settings' && <Settings user={user} onLogout={handleLogout} />}
        </main>
      </div>
    </div>
  );
}
