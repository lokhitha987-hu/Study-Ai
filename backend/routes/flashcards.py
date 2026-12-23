import uuid
from datetime import datetime, timezone
from flask import Blueprint, g, jsonify, request

from ai_service import ai_service
from analytics_engine import calculate_sm2
from auth_utils import require_auth
from storage import store

flashcards_bp = Blueprint("flashcards", __name__, url_prefix="/api/flashcards")


def _enrich_deck(deck: dict) -> dict:
    today_str = datetime.now(timezone.utc).date().isoformat()
    cards = sorted(deck.get("cards", []), key=lambda c: (c.get("due_date") or today_str, c.get("id", "")))
    due_count = sum(1 for c in cards if (c.get("due_date") or today_str) <= today_str)
    mastered = sum(1 for c in cards if c.get("repetitions", 0) >= 2 and (c.get("last_quality") or 0) >= 4)
    return {
        **deck,
        "cards": cards,
        "card_count": len(cards),
        "due_count": due_count,
        "mastered_count": mastered,
    }


@flashcards_bp.get("/decks")
@require_auth
def list_decks():
    uid = g.current_user["id"]
    data = store.read()
    decks = [_enrich_deck(d) for d in data["decks"] if d.get("user_id") == uid]
    decks.sort(key=lambda d: (-d["due_count"], d.get("created_at", "")))
    return jsonify({"decks": decks})


@flashcards_bp.get("/decks/<deck_id>")
@require_auth
def get_deck(deck_id: str):
    uid = g.current_user["id"]
    data = store.read()
    for d in data["decks"]:
        if d.get("id") == deck_id and d.get("user_id") == uid:
            return jsonify({"deck": _enrich_deck(d)})
    return jsonify({"error": "Flashcard deck not found."}), 404


@flashcards_bp.post("/decks/generate")
@require_auth
def generate_deck():
    uid = g.current_user["id"]
    body = request.get_json(silent=True) or {}
    title = (body.get("title") or "").strip()
    subject = (body.get("subject") or "General").strip()
    topic = (body.get("topic") or title or "Study Topic").strip()
    material_id = body.get("material_id") or ""
    source_text = (body.get("source_text") or "").strip()
    count = max(3, min(12, int(body.get("count") or 5)))

    if material_id and not source_text:
        data = store.read()
        for m in data["materials"]:
            if m.get("id") == material_id and m.get("user_id") == uid:
                source_text = m.get("raw_text", "")
                subject = m.get("subject", subject)
                topic = m.get("topic", topic)
                if not title:
                    title = f"{m.get('title', topic)} Cards"
                break

    if not title:
        title = f"{topic} Flashcards"

    model = store.get_groq_model()
    raw_cards, ai_mode = ai_service.generate_flashcards(topic, subject, source_text, count, model)
    today_str = datetime.now(timezone.utc).date().isoformat()
    cards = [
        {
            "id": f"card_{uuid.uuid4().hex[:10]}",
            "front": c["front"],
            "back": c["back"],
            "hint": c.get("hint", ""),
            "ease": 2.5,
            "interval": 0,
            "repetitions": 0,
            "due_date": today_str,
            "last_quality": None,
            "last_reviewed": None,
        }
        for c in raw_cards
    ]

    deck = {
        "id": f"deck_{uuid.uuid4().hex[:10]}",
        "user_id": uid,
        "title": title,
        "subject": subject,
        "topic": topic,
        "material_id": material_id,
        "description": f"AI-curated deck • {len(cards)} active-recall cards.",
        "ai_mode": ai_mode,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "cards": cards,
    }

    def _add(data: dict):
        data["decks"].append(deck)

    store.mutate(_add)
    return jsonify({"deck": _enrich_deck(deck), "ai_mode": ai_mode}), 201


@flashcards_bp.post("/decks/<deck_id>/cards/<card_id>/review")
@require_auth
def review_card(deck_id: str, card_id: str):
    uid = g.current_user["id"]
    body = request.get_json(silent=True) or {}
    rating = int(body.get("rating", 3))  # 1=Again, 2=Hard, 3=Good, 4=Easy
    quality_map = {1: 1, 2: 3, 3: 4, 4: 5}
    quality = quality_map.get(rating, max(0, min(5, rating)))

    updated_card = {}
    updated_deck = {}

    def _review(data: dict):
        nonlocal updated_card, updated_deck
        for d in data["decks"]:
            if d.get("id") == deck_id and d.get("user_id") == uid:
                for c in d.get("cards", []):
                    if c.get("id") == card_id:
                        sm2 = calculate_sm2(
                            quality=quality,
                            repetitions=c.get("repetitions", 0),
                            interval=c.get("interval", 0),
                            ease=c.get("ease", 2.5),
                        )
                        c.update(sm2)
                        updated_card = dict(c)
                        updated_deck = _enrich_deck(d)
                        return True
        return False

    found = store.mutate(_review)
    if not found:
        return jsonify({"error": "Card or deck not found."}), 404
    store.record_study_minutes(uid, 2)
    return jsonify({"card": updated_card, "deck": updated_deck})


@flashcards_bp.delete("/decks/<deck_id>")
@require_auth
def delete_deck(deck_id: str):
    uid = g.current_user["id"]

    def _del(data: dict):
        before = len(data["decks"])
        data["decks"] = [d for d in data["decks"] if not (d["id"] == deck_id and d.get("user_id") == uid)]
        return before - len(data["decks"])

    removed = store.mutate(_del)
    if not removed:
        return jsonify({"error": "Deck not found."}), 404
    return jsonify({"ok": True})
