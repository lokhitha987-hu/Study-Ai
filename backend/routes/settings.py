from flask import Blueprint, g, jsonify, request

import config
from ai_service import ai_service
from auth_utils import require_auth
from storage import store

settings_bp = Blueprint("settings", __name__, url_prefix="/api/settings")


@settings_bp.get("")
@require_auth
def get_settings():
    uid = g.current_user["id"]
    model = store.get_groq_model()
    return jsonify({
        "groq_live": config.is_groq_live(),
        "ai_mode": "groq" if config.is_groq_live() else "demo",
        "groq_model": model,
        "available_models": config.AVAILABLE_MODELS,
        "storage": store.counts_for_user(uid),
    })


ASSISTANT_MODE_MAP = {
    "deep": "openai/gpt-oss-120b",
    "balanced": "openai/gpt-oss-120b",
    "quick": "openai/gpt-oss-20b",
}


@settings_bp.post("/mode")
@require_auth
def update_assistant_mode():
    body = request.get_json(silent=True) or {}
    mode = (body.get("mode") or "deep").strip().lower()
    if mode not in ASSISTANT_MODE_MAP:
        return jsonify({"error": "Invalid study assistant mode."}), 400
    store.set_groq_model(ASSISTANT_MODE_MAP[mode])
    return jsonify({"assistant_mode": mode})


@settings_bp.post("/model")
@require_auth
def update_model():
    body = request.get_json(silent=True) or {}
    model_id = (body.get("model") or "").strip()
    valid_ids = {m["id"] for m in config.AVAILABLE_MODELS}
    if not model_id or model_id not in valid_ids:
        return jsonify({"error": "Invalid model selection."}), 400
    saved = store.set_groq_model(model_id)
    return jsonify({"groq_model": saved})


@settings_bp.post("/test-groq")
@require_auth
def test_groq():
    model = store.get_groq_model()
    return jsonify(ai_service.ping(model))


@settings_bp.post("/reset-seed")
@require_auth
def reset_seed():
    uid = g.current_user["id"]
    store.seed_user_workspace(uid, force=True)
    return jsonify({"ok": True, "storage": store.counts_for_user(uid)})
