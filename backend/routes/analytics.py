from flask import Blueprint, g, jsonify

from analytics_engine import build_analytics_summary
from auth_utils import require_auth
from storage import store

analytics_bp = Blueprint("analytics", __name__, url_prefix="/api/analytics")


@analytics_bp.get("")
@require_auth
def get_analytics():
    uid = g.current_user["id"]
    data = store.read()
    summary = build_analytics_summary(
        materials=[m for m in data["materials"] if m.get("user_id") == uid],
        decks=[d for d in data["decks"] if d.get("user_id") == uid],
        attempts=[a for a in data["quiz_attempts"] if a.get("user_id") == uid],
        sessions=[s for s in data["sessions"] if s.get("user_id") == uid],
        study_logs=[l for l in data["study_logs"] if l.get("user_id") == uid],
    )
    return jsonify(summary)
