import uuid
from datetime import datetime, timezone
from flask import Blueprint, g, jsonify, request

from ai_service import ai_service
from analytics_engine import build_analytics_summary
from auth_utils import require_auth
from storage import store

scheduler_bp = Blueprint("scheduler", __name__, url_prefix="/api/scheduler")


@scheduler_bp.get("/sessions")
@require_auth
def list_sessions():
    uid = g.current_user["id"]
    data = store.read()
    items = [s for s in data["sessions"] if s.get("user_id") == uid]
    items.sort(key=lambda s: (s.get("date", ""), s.get("time", "")))
    return jsonify({"sessions": items})


@scheduler_bp.post("/sessions")
@require_auth
def create_session():
    uid = g.current_user["id"]
    body = request.get_json(silent=True) or {}
    title = (body.get("title") or "").strip()
    if not title:
        return jsonify({"error": "Session title is required."}), 400
    today_str = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    session_item = {
        "id": f"ses_{uuid.uuid4().hex[:10]}",
        "user_id": uid,
        "title": title,
        "subject": (body.get("subject") or "General").strip(),
        "topic": (body.get("topic") or title).strip(),
        "date": (body.get("date") or today_str).strip(),
        "time": (body.get("time") or "18:00").strip()[:5],
        "duration_min": max(10, min(240, int(body.get("duration_min") or 40))),
        "session_type": (body.get("session_type") or "Deep Work").strip(),
        "priority": body.get("priority") if body.get("priority") in ("high", "medium", "low") else "medium",
        "completed": False,
    }

    def _add(data: dict):
        data["sessions"].append(session_item)

    store.mutate(_add)
    return jsonify({"session": session_item}), 201


@scheduler_bp.patch("/sessions/<session_id>")
@require_auth
def update_session(session_id: str):
    uid = g.current_user["id"]
    body = request.get_json(silent=True) or {}
    updated = {}

    def _upd(data: dict):
        nonlocal updated
        for s in data["sessions"]:
            if s.get("id") == session_id and s.get("user_id") == uid:
                if "completed" in body:
                    was = bool(s.get("completed"))
                    now = bool(body["completed"])
                    s["completed"] = now
                    if not was and now:
                        # record study minutes after mutation
                        pass
                for field in ("title", "subject", "topic", "date", "time", "duration_min", "session_type", "priority"):
                    if field in body:
                        s[field] = body[field]
                updated = dict(s)
                return True
        return False

    found = store.mutate(_upd)
    if not found:
        return jsonify({"error": "Study session not found."}), 404
    if body.get("completed"):
        store.record_study_minutes(uid, int(updated.get("duration_min", 25)))
    return jsonify({"session": updated})


@scheduler_bp.delete("/sessions/<session_id>")
@require_auth
def delete_session(session_id: str):
    uid = g.current_user["id"]

    def _del(data: dict):
        before = len(data["sessions"])
        data["sessions"] = [s for s in data["sessions"] if not (s["id"] == session_id and s.get("user_id") == uid)]
        return before - len(data["sessions"])

    removed = store.mutate(_del)
    if not removed:
        return jsonify({"error": "Study session not found."}), 404
    return jsonify({"ok": True})


@scheduler_bp.post("/auto-plan")
@require_auth
def auto_plan():
    uid = g.current_user["id"]
    body = request.get_json(silent=True) or {}
    days = max(1, min(7, int(body.get("days") or 3)))
    daily_minutes = max(20, min(240, int(body.get("daily_minutes") or 60)))

    data = store.read()
    analytics = build_analytics_summary(
        materials=[m for m in data["materials"] if m.get("user_id") == uid],
        decks=[d for d in data["decks"] if d.get("user_id") == uid],
        attempts=[a for a in data["quiz_attempts"] if a.get("user_id") == uid],
        sessions=[s for s in data["sessions"] if s.get("user_id") == uid],
        study_logs=[l for l in data["study_logs"] if l.get("user_id") == uid],
    )
    prioritized = analytics["weak_topics"] or analytics["topics"]
    model = store.get_groq_model()
    generated, ai_mode = ai_service.generate_schedule(prioritized, days, daily_minutes, model)

    created = []
    for item in generated:
        ses = {
            "id": f"ses_{uuid.uuid4().hex[:10]}",
            "user_id": uid,
            "completed": False,
            **item,
        }
        created.append(ses)

    def _add(d: dict):
        d["sessions"].extend(created)

    store.mutate(_add)
    return jsonify({"sessions": created, "ai_mode": ai_mode}), 201
