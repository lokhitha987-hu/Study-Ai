import uuid
import os
from datetime import datetime, timezone
from flask import Blueprint, jsonify, make_response, request, session
from werkzeug.security import check_password_hash, generate_password_hash
import requests

from auth_utils import COOKIE_NAME, get_current_user, issue_token, public_user
from storage import store

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")


def _auth_response(user: dict, status: int = 200):
    token = issue_token(user["id"])
    session["user_id"] = user["id"]
    resp = make_response(jsonify({"token": token, "user": public_user(user)}), status)
    resp.set_cookie(
        COOKIE_NAME,
        token,
        max_age=60 * 60 * 24 * 14,
        httponly=True,
        samesite="Lax",
        path="/",
    )
    return resp


@auth_bp.post("/register")
def register():
    body = request.get_json(silent=True) or {}
    name = (body.get("name") or "").strip()
    email = (body.get("email") or "").strip().lower()
    password = body.get("password") or ""

    if not name or not email or not password:
        return jsonify({"error": "Name, email, and password are required."}), 400
    if "@" not in email or "." not in email.split("@")[-1]:
        return jsonify({"error": "Please enter a valid email address."}), 400
    if len(password) < 6:
        return jsonify({"error": "Password must be at least 6 characters long."}), 400
    if store.get_user_by_email(email):
        return jsonify({"error": "An account with this email already exists. Please sign in."}), 409

    user = {
        "id": f"usr_{uuid.uuid4().hex[:10]}",
        "name": name,
        "email": email,
        "password_hash": generate_password_hash(password),
        "provider": "email",
        "avatar_url": "",
        "created_at": datetime.now(timezone.utc).isoformat(),
    }

    def _add(data: dict):
        data["users"].append(user)

    store.mutate(_add)
    store.seed_user_workspace(user["id"])
    return _auth_response(user, 201)


@auth_bp.post("/login")
def login():
    body = request.get_json(silent=True) or {}
    email = (body.get("email") or "").strip().lower()
    password = body.get("password") or ""

    if not email or not password:
        return jsonify({"error": "Email and password are required."}), 400

    user = store.get_user_by_email(email)
    if not user:
        return jsonify({"error": "No account found for this email. Create an account first."}), 401
    if user.get("provider") == "google" and not user.get("password_hash"):
        return jsonify({"error": "This account uses Google Sign-In. Click Continue with Google."}), 401
    if not check_password_hash(user.get("password_hash", ""), password):
        return jsonify({"error": "Incorrect password. Please try again."}), 401

    store.seed_user_workspace(user["id"])
    return _auth_response(user, 200)


@auth_bp.post("/google")
def google_login():
    """Verify a Firebase Google ID token and create or log in the local user."""
    body = request.get_json(silent=True) or {}
    id_token = (body.get("idToken") or "").strip()
    if not id_token:
        return jsonify({"error": "Firebase ID token is required."}), 400

    claims = _verify_firebase_id_token(id_token)
    if not claims:
        return jsonify({"error": "Google sign-in could not be verified. Please try again."}), 401

    email = (claims.get("email") or "").strip().lower()
    name = (claims.get("name") or email.split("@")[0].replace(".", " ").title()).strip()
    email_verified = claims.get("email_verified")
    if not email or email_verified not in (True, "true", "True"):
        return jsonify({"error": "A verified Google email address is required."}), 401

    existing = store.get_user_by_email(email)
    if existing:
        store.seed_user_workspace(existing["id"])
        return _auth_response(existing, 200)

    user = {
        "id": f"usr_{uuid.uuid4().hex[:10]}",
        "name": name,
        "email": email,
        "password_hash": "",
        "provider": "google",
        "avatar_url": "",
        "created_at": datetime.now(timezone.utc).isoformat(),
    }

    def _add(data: dict):
        data["users"].append(user)

    store.mutate(_add)
    store.seed_user_workspace(user["id"])
    return _auth_response(user, 200)


def _verify_firebase_id_token(id_token: str):
    project_id = os.getenv("FIREBASE_PROJECT_ID", "").strip()
    if not project_id:
        print("[firebase-auth] FIREBASE_PROJECT_ID is not configured", flush=True)
        return None

    try:
        import jwt

        certs_response = requests.get(
            "https://www.googleapis.com/robot/v1/metadata/x509/"
            "securetoken@system.gserviceaccount.com",
            timeout=10,
        )
        certs_response.raise_for_status()
        certs = certs_response.json()
        header = jwt.get_unverified_header(id_token)
        certificate = certs.get(header.get("kid"))
        if certificate:
            claims = jwt.decode(
                id_token,
                certificate,
                algorithms=["RS256"],
                audience=project_id,
                issuer=f"https://securetoken.google.com/{project_id}",
            )
            if claims.get("email"):
                return claims
    except Exception as exc:
        print(f"[firebase-auth] certificate verification failed: {type(exc).__name__}: {exc}", flush=True)

    try:
        import firebase_admin
        from firebase_admin import auth as firebase_auth

        if not firebase_admin._apps:
            firebase_admin.initialize_app(
                options={"projectId": project_id},
            )
        claims = firebase_auth.verify_id_token(id_token)
        if claims.get("aud") == project_id:
            return claims
    except Exception as exc:
        print(f"[firebase-auth] firebase-admin verification failed: {type(exc).__name__}: {exc}", flush=True)

    try:
        verified = requests.get(
            "https://oauth2.googleapis.com/tokeninfo",
            params={"id_token": id_token},
            timeout=10,
        )
        if not verified.ok:
            return None
        claims = verified.json()
        if (
            claims.get("aud") == project_id
            and claims.get("iss") in (
                "accounts.google.com",
                "https://accounts.google.com",
                f"https://securetoken.google.com/{project_id}",
            )
            and claims.get("email")
        ):
            return claims
    except requests.RequestException as exc:
        print(f"[firebase-auth] tokeninfo verification failed: {type(exc).__name__}: {exc}", flush=True)
        return None
    print("[firebase-auth] tokeninfo/fallback claims did not match project or required claims", flush=True)
    return None


@auth_bp.get("/me")
def me():
    user = get_current_user()
    if not user:
        return jsonify({"authenticated": False, "user": None}), 200
    return jsonify({"authenticated": True, "user": public_user(user)}), 200


@auth_bp.post("/logout")
def logout():
    session.pop("user_id", None)
    resp = make_response(jsonify({"ok": True}))
    resp.delete_cookie(COOKIE_NAME, path="/")
    return resp
