import uuid
from datetime import datetime, timezone
from flask import Blueprint, g, jsonify, request

from ai_service import ai_service
from auth_utils import require_auth
from storage import store

quizzes_bp = Blueprint("quizzes", __name__, url_prefix="/api/quizzes")


@quizzes_bp.get("")
@require_auth
def list_quizzes():
    uid = g.current_user["id"]
    data = store.read()
    quizzes = [q for q in data["quizzes"] if q.get("user_id") == uid]
    quizzes.sort(key=lambda q: q.get("created_at", ""), reverse=True)
    attempts = [a for a in data["quiz_attempts"] if a.get("user_id") == uid]
    attempts.sort(key=lambda a: a.get("completed_at", ""), reverse=True)
    return jsonify({"quizzes": quizzes, "attempts": attempts})


@quizzes_bp.get("/<quiz_id>")
@require_auth
def get_quiz(quiz_id: str):
    uid = g.current_user["id"]
    data = store.read()
    for q in data["quizzes"]:
        if q.get("id") == quiz_id and q.get("user_id") == uid:
            return jsonify({"quiz": q})
    return jsonify({"error": "Quiz not found."}), 404


@quizzes_bp.post("/generate")
@require_auth
def generate_quiz():
    uid = g.current_user["id"]
    body = request.get_json(silent=True) or {}
    title = (body.get("title") or "").strip()
    subject = (body.get("subject") or "General").strip()
    topic = (body.get("topic") or title or "Study Topic").strip()
    difficulty = (body.get("difficulty") or "medium").strip()
    material_id = body.get("material_id") or ""
    source_text = (body.get("source_text") or "").strip()
    count = max(3, min(10, int(body.get("count") or 4)))

    if material_id and not source_text:
        data = store.read()
        for m in data["materials"]:
            if m.get("id") == material_id and m.get("user_id") == uid:
                source_text = m.get("raw_text", "")
                subject = m.get("subject", subject)
                topic = m.get("topic", topic)
                if not title:
                    title = f"{m.get('title', topic)} Quiz"
                break

    if not title:
        title = f"{topic} Practice Quiz"

    model = store.get_groq_model()
    questions, ai_mode = ai_service.generate_quiz(topic, subject, source_text, count, difficulty, model)
    quiz = {
        "id": f"quiz_{uuid.uuid4().hex[:10]}",
        "user_id": uid,
        "title": title,
        "subject": subject,
        "topic": topic,
        "difficulty": difficulty,
        "material_id": material_id,
        "ai_mode": ai_mode,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "questions": questions,
    }

    def _add(data: dict):
        data["quizzes"].append(quiz)

    store.mutate(_add)
    return jsonify({"quiz": quiz, "ai_mode": ai_mode}), 201


@quizzes_bp.post("/<quiz_id>/submit")
@require_auth
def submit_quiz(quiz_id: str):
    uid = g.current_user["id"]
    body = request.get_json(silent=True) or {}
    answers = body.get("answers") or []

    data = store.read()
    quiz = next((q for q in data["quizzes"] if q.get("id") == quiz_id and q.get("user_id") == uid), None)
    if not quiz:
        return jsonify({"error": "Quiz not found."}), 404

    questions = quiz.get("questions", [])
    results = []
    score = 0
    for idx, q in enumerate(questions):
        chosen = answers[idx] if idx < len(answers) else None
        correct = q.get("answer_index", 0)
        is_correct = chosen == correct
        if is_correct:
            score += 1
        results.append({
            "question_id": q.get("id", f"q{idx+1}"),
            "question": q["question"],
            "options": q["options"],
            "chosen_index": chosen,
            "correct_index": correct,
            "is_correct": is_correct,
            "explanation": q.get("explanation", ""),
        })

    total = max(1, len(questions))
    accuracy = round((score / total) * 100.0, 1)
    attempt = {
        "id": f"att_{uuid.uuid4().hex[:10]}",
        "user_id": uid,
        "quiz_id": quiz_id,
        "quiz_title": quiz.get("title", "Quiz"),
        "subject": quiz.get("subject", "General"),
        "topic": quiz.get("topic", "General"),
        "score": score,
        "total": len(questions),
        "accuracy": accuracy,
        "answers": answers,
        "completed_at": datetime.now(timezone.utc).isoformat(),
    }

    def _add(d: dict):
        d["quiz_attempts"].append(attempt)

    store.mutate(_add)
    store.record_study_minutes(uid, max(5, len(questions) * 2))
    return jsonify({"attempt": attempt, "results": results})
