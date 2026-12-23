import io
import uuid
from datetime import datetime, timezone
from flask import Blueprint, g, jsonify, request
from pypdf import PdfReader

from ai_service import ai_service
from auth_utils import require_auth
from storage import store

materials_bp = Blueprint("materials", __name__, url_prefix="/api/materials")


def _extract_upload_text(file_storage) -> tuple[str, str]:
    filename = (file_storage.filename or "").lower()
    raw_bytes = file_storage.read()
    if filename.endswith(".pdf"):
        reader = PdfReader(io.BytesIO(raw_bytes))
        pages = [p.extract_text() or "" for p in reader.pages]
        return "\n\n".join(pages).strip(), "pdf"
    return raw_bytes.decode("utf-8", errors="ignore").strip(), "file"


@materials_bp.get("")
@require_auth
def list_materials():
    uid = g.current_user["id"]
    data = store.read()
    items = [m for m in data["materials"] if m.get("user_id") == uid]
    items.sort(key=lambda m: m.get("created_at", ""), reverse=True)
    return jsonify({"materials": items})


@materials_bp.post("/summarize")
@require_auth
def summarize_material():
    uid = g.current_user["id"]
    source_type = "notes"
    if request.content_type and "multipart/form-data" in request.content_type:
        title = (request.form.get("title") or "").strip()
        subject = (request.form.get("subject") or "General").strip()
        topic = (request.form.get("topic") or title or "Study Topic").strip()
        style = (request.form.get("style") or "executive").strip()
        raw_text = (request.form.get("content") or "").strip()
        uploaded = request.files.get("file")
        if uploaded and uploaded.filename:
            try:
                extracted, source_type = _extract_upload_text(uploaded)
                if extracted:
                    raw_text = extracted
                if not title:
                    title = uploaded.filename.rsplit(".", 1)[0].replace("_", " ").replace("-", " ")
            except Exception as e:
                return jsonify({"error": f"Could not read uploaded file: {e}"}), 400
    else:
        body = request.get_json(silent=True) or {}
        title = (body.get("title") or "").strip()
        subject = (body.get("subject") or "General").strip()
        topic = (body.get("topic") or title or "Study Topic").strip()
        style = (body.get("style") or "executive").strip()
        raw_text = (body.get("content") or "").strip()

    if not raw_text:
        return jsonify({"error": "Please paste study notes or upload a PDF/TXT/MD file."}), 400
    if not title:
        title = " ".join(raw_text.split()[:6]) or "Untitled Notes"
    if not topic:
        topic = title

    model = store.get_groq_model()
    summary, ai_mode = ai_service.summarize(title, subject, raw_text, style, model)

    material = {
        "id": f"mat_{uuid.uuid4().hex[:10]}",
        "user_id": uid,
        "title": title,
        "subject": subject,
        "topic": topic,
        "style": style,
        "source_type": source_type,
        "raw_text": raw_text[:15000],
        "summary": summary,
        "ai_mode": ai_mode,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }

    def _add(data: dict):
        data["materials"].append(material)

    store.mutate(_add)
    store.record_study_minutes(uid, 10)
    return jsonify({"material": material, "ai_mode": ai_mode}), 201


@materials_bp.delete("/<material_id>")
@require_auth
def delete_material(material_id: str):
    uid = g.current_user["id"]

    def _del(data: dict):
        before = len(data["materials"])
        data["materials"] = [m for m in data["materials"] if not (m["id"] == material_id and m.get("user_id") == uid)]
        return before - len(data["materials"])

    removed = store.mutate(_del)
    if not removed:
        return jsonify({"error": "Material not found."}), 404
    return jsonify({"ok": True})
