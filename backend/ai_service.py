import json
import re
from datetime import datetime, timedelta, timezone
from typing import Any

import requests

import config


def _extract_json(text: str) -> Any:
    text = (text or "").strip()
    if not text:
        raise ValueError("Empty LLM response")
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        pass
    # Strip markdown code fences if present
    fenced = re.search(r"```(?:json)?\s*([\s\S]*?)```", text)
    if fenced:
        return json.loads(fenced.group(1).strip())
    # Find first JSON object or array
    start_obj = text.find("{")
    end_obj = text.rfind("}")
    if start_obj != -1 and end_obj > start_obj:
        return json.loads(text[start_obj : end_obj + 1])
    raise ValueError("No valid JSON found in LLM response")


class GroqAIService:
    def _call_groq(self, system_prompt: str, user_prompt: str, model: str) -> tuple[dict | None, str | None]:
        api_key = config.get_groq_api_key()
        if not api_key:
            return None, "GROQ_API_KEY not configured"

        headers = {
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
            "User-Agent": "StudyAI/1.0",
        }
        payload = {
            "model": model or config.DEFAULT_GROQ_MODEL,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            "temperature": 0.35,
            "response_format": {"type": "json_object"},
        }
        try:
            resp = requests.post(config.GROQ_API_URL, headers=headers, json=payload, timeout=45)
            if resp.status_code == 400 and "response_format" in resp.text:
                payload.pop("response_format", None)
                resp = requests.post(config.GROQ_API_URL, headers=headers, json=payload, timeout=45)
            if resp.status_code >= 400:
                return None, f"Groq HTTP {resp.status_code}: {resp.text[:200]}"
            body = resp.json()
            content = body["choices"][0]["message"]["content"]
            return _extract_json(content), None
        except Exception as e:
            return None, f"{type(e).__name__}: {str(e)[:200]}"

    def ping(self, model: str) -> dict:
        if not config.is_groq_live():
            return {"live": False, "model": model, "message": "GROQ_API_KEY is not set; using demo fallback."}
        data, err = self._call_groq(
            "Return strictly valid JSON: {\"status\": \"ok\", \"message\": \"short greeting\"}.",
            "Confirm you are online.",
            model,
        )
        if err:
            return {"live": False, "model": model, "error": err}
        return {"live": True, "model": model, "reply": data}

    def summarize(self, title: str, subject: str, raw_text: str, style: str, model: str) -> tuple[dict, str]:
        style_guide = {
            "executive": "concise executive overview with high-impact takeaways",
            "bullet": "crisp bullet-point takeaways easy to skim",
            "detailed": "thorough structured study guide covering nuance and mechanisms",
            "exam_prep": "exam-focused synthesis highlighting testable distinctions and pitfalls",
        }.get(style, "concise executive overview")

        system_prompt = (
            "You are Study AI, an expert academic tutor. Respond strictly in JSON with keys: "
            '{"overview": string, "takeaways": [string], "key_terms": [{"term": string, "definition": string}], '
            '"exam_tips": [string]}.'
        )
        user_prompt = (
            f"Title: {title}\nSubject: {subject}\nStyle: {style_guide}\n\n"
            f"Source Notes:\n{raw_text[:10000]}"
        )
        result, _err = self._call_groq(system_prompt, user_prompt, model)
        if isinstance(result, dict) and result.get("overview"):
            return {
                "overview": str(result.get("overview", "")),
                "takeaways": [str(x) for x in result.get("takeaways", [])][:8],
                "key_terms": [
                    {"term": str(t.get("term", "")), "definition": str(t.get("definition", ""))}
                    for t in result.get("key_terms", [])
                    if isinstance(t, dict) and t.get("term")
                ][:8],
                "exam_tips": [str(x) for x in result.get("exam_tips", [])][:5],
            }, "groq"

        # Deterministic demo fallback (only if key unavailable or transient API error)
        sentences = [s.strip() for s in re.split(r"(?<=[.!?])\s+", raw_text.strip()) if len(s.strip()) > 20]
        overview = " ".join(sentences[:2]) or f"Structured study overview for {title} in {subject}."
        takeaways = sentences[:5] or [f"Master the core definitions and mechanisms of {title}."]
        words = re.findall(r"\b[A-Z][a-zA-Z]{4,}\b", raw_text)
        seen = []
        for w in words:
            if w not in seen and w.lower() not in ("there", "their", "these", "those", "which"):
                seen.append(w)
        key_terms = [{"term": w, "definition": f"Important concept referenced in {title}."} for w in seen[:4]]
        if not key_terms:
            key_terms = [{"term": title, "definition": f"Primary topic for this {subject} note set."}]
        return {
            "overview": overview,
            "takeaways": takeaways,
            "key_terms": key_terms,
            "exam_tips": [f"Practice explaining {title} out loud without looking at your notes."],
        }, "demo"

    def generate_flashcards(self, topic: str, subject: str, source_text: str, count: int, model: str) -> tuple[list[dict], str]:
        count = max(3, min(12, int(count or 5)))
        system_prompt = (
            "You are Study AI, an expert spaced-repetition flashcard author. Respond strictly in JSON with key: "
            '{"cards": [{"front": string, "back": string, "hint": string}]}. Make questions active-recall focused.'
        )
        user_prompt = (
            f"Create {count} high-yield flashcards for topic '{topic}' (subject: {subject}).\n\n"
            f"Context:\n{(source_text or topic)[:8000]}"
        )
        result, _err = self._call_groq(system_prompt, user_prompt, model)
        cards = result.get("cards") if isinstance(result, dict) else None
        if isinstance(cards, list) and len(cards) > 0:
            cleaned = []
            for c in cards[:count]:
                if isinstance(c, dict) and c.get("front") and c.get("back"):
                    cleaned.append({
                        "front": str(c["front"]).strip(),
                        "back": str(c["back"]).strip(),
                        "hint": str(c.get("hint", "")).strip(),
                    })
            if cleaned:
                return cleaned, "groq"

        # Deterministic demo fallback
        fallback = [
            {
                "front": f"What is the core principle behind {topic}?",
                "back": f"{topic} organizes fundamental mechanisms and problem-solving patterns in {subject}.",
                "hint": "Focus on the main definition.",
            },
            {
                "front": f"Why is {topic} important in {subject} exams?",
                "back": f"It connects foundational theory to applied analysis and multi-step reasoning.",
                "hint": "Think cause and effect.",
            },
            {
                "front": f"What is a common misconception about {topic}?",
                "back": f"Confusing surface terminology with the underlying conditions or constraints of {topic}.",
                "hint": "Check boundary assumptions.",
            },
        ]
        while len(fallback) < count:
            idx = len(fallback) + 1
            fallback.append({
                "front": f"Key application #{idx} of {topic}?",
                "back": f"Apply the structured steps of {topic} to solve unfamiliar {subject} problems.",
                "hint": "Recall worked examples.",
            })
        return fallback[:count], "demo"

    def generate_quiz(self, topic: str, subject: str, source_text: str, count: int, difficulty: str, model: str) -> tuple[list[dict], str]:
        count = max(3, min(10, int(count or 5)))
        system_prompt = (
            "You are Study AI, an academic exam designer. Respond strictly in JSON with key: "
            '{"questions": [{"question": string, "options": [string, string, string, string], '
            '"answer_index": integer (0-3), "explanation": string}]}.'
        )
        user_prompt = (
            f"Generate {count} multiple-choice questions on '{topic}' (subject: {subject}, difficulty: {difficulty}).\n\n"
            f"Source material:\n{(source_text or topic)[:8000]}"
        )
        result, _err = self._call_groq(system_prompt, user_prompt, model)
        qs = result.get("questions") if isinstance(result, dict) else None
        if isinstance(qs, list) and len(qs) > 0:
            cleaned = []
            for i, q in enumerate(qs[:count]):
                opts = q.get("options") if isinstance(q, dict) else None
                if isinstance(opts, list) and len(opts) >= 4 and q.get("question"):
                    ans = int(q.get("answer_index", 0))
                    ans = max(0, min(3, ans))
                    cleaned.append({
                        "id": f"q{i+1}",
                        "question": str(q["question"]).strip(),
                        "options": [str(o).strip() for o in opts[:4]],
                        "answer_index": ans,
                        "explanation": str(q.get("explanation", "")).strip() or "Review the core concept.",
                    })
            if cleaned:
                return cleaned, "groq"

        # Fallback
        fallback = []
        for i in range(count):
            fallback.append({
                "id": f"q{i+1}",
                "question": f"Which statement best describes aspect {i+1} of {topic} in {subject}?",
                "options": [
                    f"It relies on the fundamental rules of {topic}",
                    "It ignores all underlying constraints",
                    "It applies only in unrelated disciplines",
                    "It produces identical outputs regardless of input",
                ],
                "answer_index": 0,
                "explanation": f"In {subject}, mastering {topic} starts with its core governing principles.",
            })
        return fallback, "demo"

    def generate_schedule(self, weak_topics: list[dict], days: int, daily_minutes: int, model: str) -> tuple[list[dict], str]:
        days = max(1, min(7, int(days or 4)))
        today = datetime.now(timezone.utc).date()
        date_list = [(today + timedelta(days=i)).isoformat() for i in range(days)]
        topic_summary = ", ".join(
            f"{t['topic']} ({t['subject']}, mastery {t['mastery']}%)"
            for t in weak_topics[:6]
        ) or "General Review"

        system_prompt = (
            "You are Study AI, an academic study planner. Respond strictly in JSON with key: "
            '{"sessions": [{"title": string, "subject": string, "topic": string, "date": "YYYY-MM-DD", '
            '"time": "HH:MM", "duration_min": integer, "session_type": string, "priority": "high"|"medium"|"low"}]}.'
        )
        user_prompt = (
            f"Create a balanced {days}-day study plan using ONLY these dates: {date_list}. "
            f"Target ~{daily_minutes} minutes per day, prioritizing weak topics: {topic_summary}."
        )
        result, _err = self._call_groq(system_prompt, user_prompt, model)
        sessions = result.get("sessions") if isinstance(result, dict) else None
        if isinstance(sessions, list) and len(sessions) > 0:
            cleaned = []
            for s in sessions[: days * 3]:
                if isinstance(s, dict) and s.get("title"):
                    d = str(s.get("date", date_list[0]))
                    if d not in date_list:
                        d = date_list[len(cleaned) % len(date_list)]
                    cleaned.append({
                        "title": str(s["title"]).strip(),
                        "subject": str(s.get("subject", "General")).strip(),
                        "topic": str(s.get("topic", "General")).strip(),
                        "date": d,
                        "time": str(s.get("time", "18:00")).strip()[:5],
                        "duration_min": max(15, min(120, int(s.get("duration_min", 35)))),
                        "session_type": str(s.get("session_type", "Deep Work")).strip(),
                        "priority": s.get("priority") if s.get("priority") in ("high", "medium", "low") else "medium",
                    })
            if cleaned:
                return cleaned, "groq"

        # Fallback
        fallback = []
        pool = weak_topics or [{"topic": "Core Review", "subject": "General", "mastery": 50}]
        for idx, d in enumerate(date_list):
            t = pool[idx % len(pool)]
            fallback.append({
                "title": f"Targeted drill: {t['topic']}",
                "subject": t.get("subject", "General"),
                "topic": t["topic"],
                "date": d,
                "time": "18:00",
                "duration_min": min(60, max(25, int(daily_minutes))),
                "session_type": "Quiz Drill" if idx % 2 == 0 else "Flashcards",
                "priority": "high" if t.get("mastery", 50) < 60 else "medium",
            })
        return fallback, "demo"


ai_service = GroqAIService()
