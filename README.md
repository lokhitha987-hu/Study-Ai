# Study AI — Personal Learning Studio

Full-stack AI learning platform with a **Python / Flask backend**, **live Groq AI inference**, **atomic JSON / optional Firebase Firestore storage**, and a **React + Vite + Recharts frontend**.

## Features
- **Authentication Gate**: Email/password sign up & sign in (PBKDF2 hashed passwords) plus **Continue with Google**, backed by signed Bearer tokens + HTTP-only cookies. User profile and Logout button live in the sidebar.
- **Smart Summaries**: Paste notes or upload PDF / TXT / MD files (`pypdf`), choose summary style (`exam_prep`, `executive`, `bullet`, `detailed`), and convert directly into flashcard decks or quizzes.
- **SM-2 Flashcards**: Preloaded deck cards for instant opening, 3D flip study mode, keyboard shortcuts (`Space` to flip, `1–4` to rate Again / Hard / Good / Easy), and live due-count scheduling.
- **Adaptive Quizzes**: Generate topic-focused MCQs, take interactive checkpoints with instant answer explanations, and track attempt history.
- **Weak-Topic Analytics**: Mastery blends **72% quiz accuracy + 28% flashcard confidence**, plotted against a 60% weak-topic threshold with 7-day study minutes and filterable diagnostics.
- **Study Scheduler**: Day-grouped agenda, completion toggles, manual add modal, and **AI Auto-Plan** targeting weak topics.
- **Settings**: Live Groq AI vs Demo fallback status badge, **Test Live Groq Connection** button, model switcher (`openai/gpt-oss-120b` default), storage counts, and sample data reset.

---

## Project Structure
```text
study-ai/
├── backend/
│   ├── app.py                # Flask server + SPA static serving (port 5000)
│   ├── config.py             # Loads .env (override=False) & Groq/storage settings
│   ├── auth_utils.py         # Signed token + cookie + session auth helper
│   ├── storage.py            # Thread-safe atomic JSON store (+ optional Firestore)
│   ├── ai_service.py         # Live Groq API client with JSON extraction fallback
│   ├── analytics_engine.py   # SM-2 algorithm & weak-topic mastery scoring
│   ├── seed_data.py          # Per-user academic seed dataset
│   ├── routes/               # auth, materials, flashcards, quizzes, analytics, scheduler, settings
│   ├── .env.example          # Environment variable template
│   └── requirements.txt      # Python dependencies
├── frontend/
│   ├── src/
│   │   ├── App.jsx           # Auth gate & main sidebar shell
│   │   ├── api.js            # Fetch wrapper (Bearer token + cookies + ngrok header)
│   │   ├── index.css         # Warm editorial design system
│   │   └── pages/            # AuthPage, Dashboard, Summaries, Flashcards, Quizzes, Analytics, Scheduler, Settings
│   ├── vite.config.js        # Dev server proxy (/api -> http://127.0.0.1:5000)
│   └── package.json
├── start.sh                  # One-command build & start script
└── README.md
```

---

## Local Setup

### 1. Configure `backend/.env`
Copy the template and set your Groq API key:
```bash
cp backend/.env.example backend/.env
```
Edit `backend/.env`:
```env
GROQ_API_KEY=gsk_your_real_groq_api_key
GROQ_MODEL=openai/gpt-oss-120b
STORAGE_BACKEND=json
PORT=5000
FLASK_DEBUG=false
SESSION_SECRET=replace-with-a-random-secret
```
> **Note:** `backend/config.py` uses `load_dotenv(override=False)`, so an environment variable `GROQ_API_KEY` injected at runtime automatically activates **Live Groq AI** mode without needing to duplicate your key on disk.

### 2. Install Backend Dependencies
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -r requirements.txt
```

### 3. Build Frontend & Run Flask (Single Port `5000`)
```bash
cd ../frontend
npm install
npm run build

cd ../backend
python3 app.py
```
Open **http://localhost:5000** in your browser.

*(Or simply run `chmod +x start.sh && ./start.sh` from `study-ai/`.)*

### Optional: Vite Dev Mode (Hot Reload)
Run Flask on port `5000` in Terminal 1, and in Terminal 2:
```bash
cd frontend
npm run dev
```
Open **http://localhost:5173** — Vite proxies `/api/*` directly to Flask on port `5000`.

### Optional: Firebase Firestore Storage
Set in `backend/.env`:
```env
STORAGE_BACKEND=firebase
FIREBASE_CREDENTIALS_PATH=/path/to/serviceAccountKey.json
```
Install `firebase-admin`:
```bash
pip install firebase-admin
```
If Firebase credentials are missing or invalid, Study AI gracefully falls back to atomic local JSON (`backend/data/store.json`).

### Firebase Google Sign-In
1. Create/select a Firebase project, then enable **Authentication > Sign-in method > Google**.
2. Add `localhost` and the deployed origin (including ngrok HTTPS origins) to **Authentication > Settings > Authorized domains**.
3. Create/register a Web app in Firebase and copy its config to `frontend/.env` (you can start from `frontend/.env.example`):
   ```env
   VITE_FIREBASE_API_KEY=your_firebase_web_api_key
   VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=your-project-id
   VITE_FIREBASE_APP_ID=your_firebase_app_id
   ```
4. Set the same project ID in `backend/.env`:
   ```env
   FIREBASE_PROJECT_ID=your-project-id
   ```
5. Restart both the frontend and backend. The Google button opens Firebase's popup and the backend verifies the resulting Firebase ID token before creating or logging in the local user.

---

## Exposing Study AI with ngrok

Because Flask serves **both** the React bundle (`frontend/dist`) and all `/api/*` routes on port `5000`, you only need **one** ngrok tunnel!

### 1. Install ngrok
- **macOS (Homebrew):** `brew install ngrok/ngrok/ngrok`
- **Ubuntu/Debian:**
  ```bash
  curl -sSL https://ngrok-agent.s3.amazonaws.com/ngrok.asc | sudo tee /etc/apt/trusted.gpg.d/ngrok.asc >/dev/null
  echo "deb https://ngrok-agent.s3.amazonaws.com/ngrok buster main" | sudo tee /etc/apt/sources.list.d/ngrok.list
  sudo apt update && sudo apt install ngrok
  ```
- **Windows:** Download from [ngrok.com/download](https://ngrok.com/download) or run `winget install ngrok.ngrok`

### 2. Add your ngrok Authtoken (one-time)
Sign up free at [dashboard.ngrok.com](https://dashboard.ngrok.com), copy your authtoken, and run:
```bash
ngrok config add-authtoken YOUR_NGROK_AUTHTOKEN
```

### 3. Start Study AI and Open the Tunnel
**Terminal 1 — Start Flask (serving built React app + API on port 5000):**
```bash
cd study-ai
./start.sh
```

**Terminal 2 — Start ngrok tunnel:**
```bash
ngrok http 5000
```

Copy the **Forwarding HTTPS URL** printed by ngrok (for example, `https://abc123.ngrok-free.app`) and share/open it on any device.

### ngrok Troubleshooting
- **Interstitial warning page:** The frontend API client (`frontend/src/api.js`) already sends the `ngrok-skip-browser-warning: true` header on API requests, and Flask CORS explicitly allows it.
- **API 403 / 401 errors:** Always make sure Flask was restarted after updating `backend/.env`. Requests authenticate with both `Authorization: Bearer <token>` and HTTP-only cookies (`credentials: 'include'`).
- **Stale UI after edits:** Run `npm --prefix frontend run build` and refresh the ngrok URL so Flask serves the latest bundle.
- **Do not tunnel port 5173 alone:** Tunneling port `5000` avoids cross-origin issues and Vite host-header blocks.
