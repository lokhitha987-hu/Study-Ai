from functools import wraps
from flask import g, jsonify, request, session
from itsdangerous import BadSignature, SignatureExpired, URLSafeTimedSerializer

import config
from storage import store

_serializer = URLSafeTimedSerializer(config.SECRET_KEY, salt="study-ai-auth")
TOKEN_MAX_AGE = 60 * 60 * 24 * 14  # 14 days
COOKIE_NAME = "studyai_token"


def issue_token(user_id: str) -> str:
    return _serializer.dumps({"uid": user_id})


def verify_token(token: str) -> str | None:
    if not token:
        return None
    try:
        payload = _serializer.loads(token, max_age=TOKEN_MAX_AGE)
        return payload.get("uid")
    except (BadSignature, SignatureExpired):
        return None


def get_current_user() -> dict | None:
    auth_header = request.headers.get("Authorization", "")
    token = ""
    if auth_header.lower().startswith("bearer "):
        token = auth_header[7:].strip()
    if not token:
        token = request.cookies.get(COOKIE_NAME, "").strip()
    uid = verify_token(token) if token else session.get("user_id")
    if not uid:
        return None
    user = store.get_user_by_id(uid)
    return user


def public_user(user: dict) -> dict:
    return {
        "id": user["id"],
        "name": user["name"],
        "email": user["email"],
        "provider": user.get("provider", "email"),
        "avatar_url": user.get("avatar_url", ""),
        "created_at": user.get("created_at", ""),
    }


def require_auth(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        user = get_current_user()
        if not user:
            return jsonify({"error": "Authentication required. Please sign in."}), 401
        g.current_user = user
        return fn(*args, **kwargs)

    return wrapper
