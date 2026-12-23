from collections import defaultdict
from datetime import datetime, timedelta, timezone


def calculate_sm2(quality: int, repetitions: int, interval: int, ease: float) -> dict:
    """
    SM-2 spaced repetition update.
    UI ratings map to quality: 1=Again (1), 2=Hard (3), 3=Good (4), 4=Easy (5) or raw 0..5.
    """
    q = max(0, min(5, int(quality)))
    reps = int(repetitions or 0)
    ivl = int(interval or 0)
    ef = float(ease or 2.5)

    if q < 3:
        reps = 0
        ivl = 1
    else:
        if reps == 0:
            ivl = 1
        elif reps == 1:
            ivl = 3 if q == 3 else 6
        else:
            factor = ef if q >= 4 else max(1.2, ef - 0.15)
            ivl = max(1, round(ivl * factor))
        reps += 1

    ef = ef + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))
    ef = round(max(1.3, min(3.2, ef)), 2)

    due_date = (datetime.now(timezone.utc).date() + timedelta(days=ivl)).isoformat()
    return {
        "repetitions": reps,
        "interval": ivl,
        "ease": ef,
        "due_date": due_date,
        "last_quality": q,
        "last_reviewed": datetime.now(timezone.utc).isoformat(),
    }


def _compute_streak(study_logs: list[dict]) -> int:
    minutes_by_day = {}
    for entry in study_logs:
        d = entry.get("date")
        if d:
            minutes_by_day[d] = minutes_by_day.get(d, 0) + int(entry.get("minutes", 0))
    today = datetime.now(timezone.utc).date()
    streak = 0
    for offset in range(0, 60):
        day_str = (today - timedelta(days=offset)).isoformat()
        if minutes_by_day.get(day_str, 0) > 0:
            streak += 1
        elif offset == 0:
            continue
        else:
            break
    return streak


def build_analytics_summary(
    materials: list[dict],
    decks: list[dict],
    attempts: list[dict],
    sessions: list[dict],
    study_logs: list[dict],
) -> dict:
    """Compute mastery scores (72% quiz accuracy + 28% flashcard confidence), trends, and recommendations."""
    today_str = datetime.now(timezone.utc).date().isoformat()

    topic_meta = {}
    quiz_stats = defaultdict(lambda: {"correct": 0, "total": 0})
    card_stats = defaultdict(lambda: {"score_sum": 0.0, "count": 0, "due": 0})

    for m in materials:
        topic = m.get("topic") or m.get("title")
        if topic:
            topic_meta[topic] = m.get("subject") or "General"

    for att in attempts:
        topic = att.get("topic") or att.get("quiz_title") or "General"
        topic_meta.setdefault(topic, att.get("subject") or "General")
        quiz_stats[topic]["correct"] += int(att.get("score", 0))
        quiz_stats[topic]["total"] += int(att.get("total", 0))

    total_cards = 0
    due_cards = 0
    for deck in decks:
        topic = deck.get("topic") or deck.get("title") or "General"
        topic_meta.setdefault(topic, deck.get("subject") or "General")
        for card in deck.get("cards", []):
            total_cards += 1
            is_due = (card.get("due_date") or today_str) <= today_str
            if is_due:
                due_cards += 1
                card_stats[topic]["due"] += 1
            last_q = card.get("last_quality")
            if last_q is not None:
                # normalize 0..5 to 0..100
                conf = min(100.0, max(0.0, (float(last_q) / 5.0) * 100.0))
                card_stats[topic]["score_sum"] += conf
                card_stats[topic]["count"] += 1

    all_topics = sorted(set(topic_meta.keys()) | set(quiz_stats.keys()) | set(card_stats.keys()))
    topics = []
    for topic in all_topics:
        qs = quiz_stats[topic]
        cs = card_stats[topic]
        quiz_acc = (qs["correct"] / qs["total"] * 100.0) if qs["total"] > 0 else None
        card_conf = (cs["score_sum"] / cs["count"]) if cs["count"] > 0 else None

        if quiz_acc is not None and card_conf is not None:
            mastery = 0.72 * quiz_acc + 0.28 * card_conf
        elif quiz_acc is not None:
            mastery = quiz_acc
        elif card_conf is not None:
            mastery = card_conf
        else:
            mastery = 50.0

        mastery = round(mastery, 1)
        status = "weak" if mastery < 60 else ("developing" if mastery < 80 else "strong")
        topics.append({
            "topic": topic,
            "subject": topic_meta.get(topic, "General"),
            "mastery": mastery,
            "quiz_accuracy": round(quiz_acc, 1) if quiz_acc is not None else None,
            "flashcard_confidence": round(card_conf, 1) if card_conf is not None else None,
            "quiz_count": qs["total"],
            "due_cards": cs["due"],
            "status": status,
        })

    topics.sort(key=lambda t: t["mastery"])
    weak_topics = [t for t in topics if t["mastery"] < 60]

    # Subject breakdown
    subj_map = defaultdict(list)
    for t in topics:
        subj_map[t["subject"]].append(t["mastery"])
    subject_breakdown = [
        {"subject": s, "mastery": round(sum(vals) / len(vals), 1), "topic_count": len(vals)}
        for s, vals in sorted(subj_map.items())
    ]

    # 7-day study minutes
    minutes_by_day = {}
    for entry in study_logs:
        d = entry.get("date")
        if d:
            minutes_by_day[d] = minutes_by_day.get(d, 0) + int(entry.get("minutes", 0))
    today = datetime.now(timezone.utc).date()
    weekly_minutes = []
    for offset in range(6, -1, -1):
        dt = today - timedelta(days=offset)
        ds = dt.isoformat()
        weekly_minutes.append({
            "date": ds,
            "label": dt.strftime("%a"),
            "minutes": minutes_by_day.get(ds, 0),
        })

    # Quiz accuracy trend
    sorted_attempts = sorted(attempts, key=lambda a: a.get("completed_at", ""))
    quiz_trend = [
        {
            "label": (a.get("quiz_title") or a.get("topic") or "Quiz")[:18],
            "full_title": a.get("quiz_title") or a.get("topic") or "Quiz",
            "accuracy": round(float(a.get("accuracy", 0)), 1),
            "date": (a.get("completed_at") or "")[:10],
        }
        for a in sorted_attempts[-8:]
    ]

    avg_mastery = round(sum(t["mastery"] for t in topics) / len(topics), 1) if topics else 0.0
    total_quiz_correct = sum(a.get("score", 0) for a in attempts)
    total_quiz_q = sum(a.get("total", 0) for a in attempts)
    avg_quiz_acc = round(total_quiz_correct / total_quiz_q * 100.0, 1) if total_quiz_q > 0 else 0.0
    weekly_total_min = sum(d["minutes"] for d in weekly_minutes)
    streak = _compute_streak(study_logs)

    recommendations = []
    if weak_topics:
        wt = weak_topics[0]
        recommendations.append({
            "title": f"Prioritize {wt['topic']}",
            "detail": f"Mastery is {wt['mastery']}% (below 60% threshold). Take an adaptive quiz drill and clear {wt['due_cards']} due card(s).",
            "action": "quizzes",
            "topic": wt["topic"],
            "priority": "high",
        })
    if due_cards > 0:
        recommendations.append({
            "title": f"Clear {due_cards} due flashcard{'s' if due_cards != 1 else ''}",
            "detail": "Short SM-2 recall reviews reinforce memory before forgetting curves dip.",
            "action": "flashcards",
            "priority": "medium",
        })
    pending_today = [s for s in sessions if not s.get("completed") and s.get("date") == today_str]
    if pending_today:
        recommendations.append({
            "title": f"Complete today's {len(pending_today)} scheduled session{'s' if len(pending_today) != 1 else ''}",
            "detail": f"Next up: {pending_today[0].get('title')} ({pending_today[0].get('duration_min', 30)} min).",
            "action": "scheduler",
            "priority": "medium",
        })
    if not recommendations:
        recommendations.append({
            "title": "Summarize new study notes",
            "detail": "Upload a PDF or paste lecture notes to expand your decks and quizzes.",
            "action": "summaries",
            "priority": "low",
        })

    return {
        "kpis": {
            "overall_mastery": avg_mastery,
            "quiz_accuracy": avg_quiz_acc,
            "due_cards": due_cards,
            "total_cards": total_cards,
            "study_minutes_7d": weekly_total_min,
            "streak_days": streak,
            "weak_topic_count": len(weak_topics),
            "materials_count": len(materials),
        },
        "topics": topics,
        "weak_topics": weak_topics,
        "subject_breakdown": subject_breakdown,
        "weekly_minutes": weekly_minutes,
        "quiz_trend": quiz_trend,
        "recommendations": recommendations,
    }
