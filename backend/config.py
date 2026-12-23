import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env", override=False)

AVAILABLE_MODELS = [
    {"id": "openai/gpt-oss-120b", "name": "GPT-OSS 120B (Recommended)", "speed": "Fast & Accurate"},
    {"id": "openai/gpt-oss-20b", "name": "GPT-OSS 20B", "speed": "Ultra Fast"},
    {"id": "llama-3.3-70b-versatile", "name": "Llama 3.3 70B Versatile", "speed": "Balanced"},
    {"id": "llama-3.1-8b-instant", "name": "Llama 3.1 8B Instant", "speed": "Lowest Latency"},
    {"id": "allam-2-7b", "name": "Allam 2 7B", "speed": "Lightweight"},
]

GROQ_API_URL = os.environ.get("GROQ_API_URL", "https://api.groq.com/openai/v1/chat/completions")
DEFAULT_GROQ_MODEL = os.environ.get("GROQ_MODEL", "openai/gpt-oss-120b").strip() or "openai/gpt-oss-120b"
STORAGE_BACKEND = os.environ.get("STORAGE_BACKEND", "json").strip().lower() or "json"
FIREBASE_CREDENTIALS_PATH = os.environ.get("FIREBASE_CREDENTIALS_PATH", "").strip()
FIREBASE_CREDENTIALS_JSON = os.environ.get("FIREBASE_CREDENTIALS_JSON", "").strip()
DATA_DIR = BASE_DIR / "data"
DATA_FILE = DATA_DIR / "store.json"
FRONTEND_DIST = BASE_DIR.parent / "frontend" / "dist"
SECRET_KEY = os.environ.get("SESSION_SECRET", os.environ.get("SECRET_KEY", "study-ai-local-dev-secret-change-in-prod"))
PORT = int(os.environ.get("PORT", "5000"))
DEBUG = os.environ.get("FLASK_DEBUG", "false").lower() in ("1", "true", "yes")


def get_groq_api_key() -> str:
    key = os.environ.get("GROQ_API_KEY", "").strip()
    if not key or key.lower().startswith("your_") or key.lower() == "demo":
        return ""
    return key


def is_groq_live() -> bool:
    return bool(get_groq_api_key())
