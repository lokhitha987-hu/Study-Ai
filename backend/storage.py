import json
import os
import tempfile
import threading
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Callable

import config
from seed_data import build_user_seed


def _empty_store() -> dict:
    return {
        "users": [],
        "materials": [],
        "decks": [],
        "quizzes": [],
        "quiz_attempts": [],
        "sessions": [],
        "study_logs": [],
        "settings": {
            "groq_model": config.DEFAULT_GROQ_MODEL,
        },
    }


class StorageService:
    """Thread-safe atomic JSON storage with optional Firebase Firestore support."""

    def __init__(self, data_file: Path = config.DATA_FILE):
        self._lock = threading.RLock()
        self.data_file = Path(data_file)
        self.data_file.parent.mkdir(parents=True, exist_ok=True)
        self.backend_mode = "json"
        self._firestore = None
        self._maybe_init_firebase()
        if not self.data_file.exists():
            self._write_json(_empty_store())

    def _maybe_init_firebase(self) -> None:
        if config.STORAGE_BACKEND != "firebase":
            return
        try:
            import firebase_admin
            from firebase_admin import credentials, firestore

            if not firebase_admin._apps:
                if config.FIREBASE_CREDENTIALS_JSON:
                    cred = credentials.Certificate(json.loads(config.FIREBASE_CREDENTIALS_JSON))
                elif config.FIREBASE_CREDENTIALS_PATH and Path(config.FIREBASE_CREDENTIALS_PATH).exists():
                    cred = credentials.Certificate(config.FIREBASE_CREDENTIALS_PATH)
                else:
                    return
                firebase_admin.initialize_app(cred)
            self._firestore = firestore.client()
            self.backend_mode = "firebase"
        except Exception:
            self.backend_mode = "json"
            self._firestore = None

    def _read_json(self) -> dict:
        try:
            with open(self.data_file, "r", encoding="utf-8") as f:
                data = json.load(f)
            base = _empty_store()
            for k, v in base.items():
                data.setdefault(k, v)
            return data
        except (FileNotFoundError, json.JSONDecodeError):
            data = _empty_store()
            self._write_json(data)
            return data

    def _write_json(self, data: dict) -> None:
        fd, tmp_path = tempfile.mkstemp(dir=str(self.data_file.parent), suffix=".tmp")
        try:
            with os.fdopen(fd, "w", encoding="utf-8") as f:
                json.dump(data, f, indent=2)
                f.flush()
                os.fsync(f.fileno())
            os.replace(tmp_path, self.data_file)
        finally:
            if os.path.exists(tmp_path):
                try:
                    os.remove(tmp_path)
                except OSError:
                    pass

    def _sync_user_to_firestore(self, collection: str, doc_id: str, payload: dict) -> None:
        if not self._firestore:
            return
        try:
            self._firestore.collection(collection).document(doc_id).set(payload)
        except Exception:
            pass

    def read(self) -> dict:
        with self._lock:
            return self._read_json()

    def mutate(self, fn: Callable[[dict], Any]) -> Any:
        with self._lock:
            data = self._read_json()
            result = fn(data)
            self._write_json(data)
            return result

    def seed_user_workspace(self, user_id: str, force: bool = False) -> None:
        with self._lock:
            data = self._read_json()
            has_any = any(
                item.get("user_id") == user_id
                for col in ("materials", "decks", "quizzes")
                for item in data.get(col, [])
            )
            if has_any and not force:
                return
            if force:
                for col in ("materials", "decks", "quizzes", "quiz_attempts", "sessions", "study_logs"):
                    data[col] = [item for item in data.get(col, []) if item.get("user_id") != user_id]
            seed = build_user_seed(user_id)
            for col, items in seed.items():
                data[col].extend(items)
            self._write_json(data)

    def get_user_by_email(self, email: str) -> dict | None:
        norm = email.strip().lower()
        data = self.read()
        for u in data["users"]:
            if u.get("email", "").strip().lower() == norm:
                return u
        return None

    def get_user_by_id(self, user_id: str) -> dict | None:
        data = self.read()
        for u in data["users"]:
            if u.get("id") == user_id:
                return u
        return None

    def record_study_minutes(self, user_id: str, minutes: int) -> None:
        today_str = datetime.now(timezone.utc).strftime("%Y-%m-%d")

        def _update(data: dict):
            for entry in data["study_logs"]:
                if entry.get("user_id") == user_id and entry.get("date") == today_str:
                    entry["minutes"] = entry.get("minutes", 0) + minutes
                    return
            data["study_logs"].append({"user_id": user_id, "date": today_str, "minutes": minutes})

        self.mutate(_update)

    def counts_for_user(self, user_id: str) -> dict:
        data = self.read()
        decks = [d for d in data["decks"] if d.get("user_id") == user_id]
        return {
            "backend": self.backend_mode,
            "materials": sum(1 for m in data["materials"] if m.get("user_id") == user_id),
            "decks": len(decks),
            "cards": sum(len(d.get("cards", [])) for d in decks),
            "quizzes": sum(1 for q in data["quizzes"] if q.get("user_id") == user_id),
            "quiz_attempts": sum(1 for a in data["quiz_attempts"] if a.get("user_id") == user_id),
            "sessions": sum(1 for s in data["sessions"] if s.get("user_id") == user_id),
            "users": len(data["users"]),
        }

    def get_groq_model(self) -> str:
        data = self.read()
        return data.get("settings", {}).get("groq_model") or config.DEFAULT_GROQ_MODEL

    def set_groq_model(self, model_id: str) -> str:
        def _update(data: dict):
            data.setdefault("settings", {})["groq_model"] = model_id
            return model_id

        return self.mutate(_update)


store = StorageService()
