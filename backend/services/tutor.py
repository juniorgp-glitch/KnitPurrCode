"""MichiCode, the programming tutor inside the editor (separate from the landing FAQ bot).

Teaching rules:
  - Progressive hints (1 → 3) come from the exercise and are handed out one at a time.
  - It explains blocks, concepts and errors, but never writes the complete solution.
  - With an OpenAI key configured, free questions get an AI answer under those rules
    (and a guard rejects answers that contain the solution). Without a key, the editor's
    built-in explanation (sent by the client from the localized knowledge base) is used.
Every exchange is stored on the live session, so the teacher can follow it.
"""

from __future__ import annotations

import logging
import re

from backend.content import catalog
from backend.core import ratelimit
from backend.core.config import get_settings
from backend.core.errors import ApiError
from backend.core.security import CurrentUser
from backend.repositories import live as live_repo
from backend.services import integrity, rewards
from backend.services.coursework import SANDBOX_PREFIX, classroom_access, exercise_access

log = logging.getLogger(__name__)

NO_MORE_HINTS = {
    "es": "Ya te he dado las tres pistas de este ejercicio. Prueba a ejecutar paso a paso, "
    "revisa los errores marcados o pregúntale a tu profe.",
    "ca": "Ja t'he donat les tres pistes d'aquest exercici. Prova d'executar pas a pas, "
    "revisa els errors marcats o pregunta-ho al teu profe.",
    "en": "I've already given you the three hints for this exercise. Try running it step by step, "
    "check the marked errors or ask your teacher.",
}
HINT_PREFIX = {"es": "Pista {n} de {total}: ", "ca": "Pista {n} de {total}: ", "en": "Hint {n} of {total}: "}
NO_HINTS = {
    "es": "En un proyecto libre no tengo pistas preparadas, pero puedo explicarte cualquier bloque o error.",
    "ca": "En un projecte lliure no tinc pistes preparades, però et puc explicar qualsevol bloc o error.",
    "en": "Free projects have no prepared hints, but I can explain any block or error.",
}
LANG_NAME = {"es": "Spanish", "ca": "Catalan", "en": "English"}


def _session(user: CurrentUser, slug: str, course: str | None, lang: str | None, code: str) -> dict:
    session = live_repo.session_for(user.id, slug)
    if session:
        return session
    if slug.startswith(SANDBOX_PREFIX):
        classroom = classroom_access(user, course or "")
        lang = lang if lang in ("c", "cpp") else "c"
    else:
        exercise, classroom = exercise_access(user, slug)
        lang = exercise.lang
    return live_repo.upsert_session(
        {
            "student_id": user.id,
            "classroom_id": classroom["id"],
            "exercise_slug": slug,
            "lang": lang,
            "code": code[:20000],
        }
    )


def ask(
    user: CurrentUser,
    slug: str,
    mode: str,
    message: str,
    locale: str,
    local_answer: str,
    code: str,
    course: str | None = None,
    lang: str | None = None,
) -> dict:
    if user.role != "student":
        raise ApiError(403, "students_only")
    locale = locale if locale in ("es", "ca", "en") else "es"
    exercise = None if slug.startswith(SANDBOX_PREFIX) else catalog.get(slug)
    if not slug.startswith(SANDBOX_PREFIX) and not exercise:
        raise ApiError(404, "exercise_not_found")
    session = _session(user, slug, course, lang, code)
    ratelimit.enforce(user.id, "tutor")
    ratelimit.enforce(user.id, "tutor_day")

    live_repo.add_message(session["id"], "student", mode, message.strip()[:1000] or "·")
    if integrity.asks_for_solution(message):
        title = exercise.title[locale] if exercise else slug
        integrity.file_incident(user, title, message)
        reply = integrity.REFUSAL[locale]
        stored = live_repo.add_message(session["id"], "tutor", "error", reply)
        return {
            "reply": reply,
            "mode": mode,
            "hintLevel": None,
            "source": "integrity",
            "blocked": True,
            "messageId": stored["id"],
            "sessionId": session["id"],
        }
    hint_level = None
    source = "local"
    if mode == "hint":
        if not exercise:
            reply = NO_HINTS[locale]
        else:
            given = live_repo.hints_given(session["id"])
            if given >= len(exercise.hints):
                reply = NO_MORE_HINTS[locale]
            else:
                hint_level = given + 1
                reply = (
                    HINT_PREFIX[locale].format(n=hint_level, total=len(exercise.hints)) + exercise.hints[given][locale]
                )
        source = "hint"
    else:
        reply = None
        if get_settings().openai_enabled and mode in ("explain", "review", "error", "block"):
            reply = _ai_answer(exercise, mode, message, locale, code, local_answer)
            source = "ai" if reply else "local"
        if not reply:
            reply = local_answer.strip()[:3000] or NO_HINTS[locale]
    stored = live_repo.add_message(session["id"], "tutor", mode, reply)
    asked = sum(1 for m in live_repo.messages(session["id"]) if m["role"] == "student")
    unlocked = rewards.on_tutor(user, mode, asked)
    return {
        "unlocked": unlocked,
        "reply": reply,
        "mode": mode,
        "hintLevel": hint_level,
        "source": source,
        "messageId": stored["id"],
        "sessionId": session["id"],
    }


def history(user: CurrentUser, slug: str) -> list[dict]:
    session = live_repo.session_for(user.id, slug)
    return live_repo.messages(session["id"]) if session else []


# ── optional AI answers (organizers' OpenAI key, in-app feature only) ──
SYSTEM_PROMPT = """You are MichiCode, a friendly cat who tutors school students learning {language}.
Rules you must always follow:
- Teach, never solve: do NOT write the complete program or the full corrected code. At most show a
  2-line generic example that is not the exercise's answer.
- Prefer questions and small steps. Point to the block or line involved and explain the concept.
- Be short (max 120 words), warm and concrete. Answer in {locale_name}.
- If asked for the solution, refuse kindly and offer a hint instead."""


def _looks_like_solution(answer: str, exercise) -> bool:
    if exercise is None:
        return False
    code_lines = [ln for ln in answer.splitlines() if re.search(r"[;{}]\s*$", ln.strip())]
    if len(code_lines) > 4:
        return True
    solution_lines = {ln.strip() for ln in exercise.solution.splitlines() if len(ln.strip()) > 12}
    return sum(1 for ln in answer.splitlines() if ln.strip() in solution_lines) >= 2


def _ai_answer(exercise, mode: str, message: str, locale: str, code: str, local_answer: str) -> str | None:
    settings = get_settings()
    try:
        from openai import OpenAI

        client = OpenAI(api_key=settings.openai_api_key, timeout=20)
        context = []
        if exercise:
            context.append(f"Exercise: {exercise.title['en']}. Task: {exercise.statement['en']}")
        context.append(f"Student code:\n{code[:4000]}")
        if local_answer:
            context.append(f"Reference explanation from the editor (accurate, use it): {local_answer[:1500]}")
        context.append(f"Request type: {mode}. Student says: {message[:800]}")
        response = client.chat.completions.create(
            model=settings.openai_model or "gpt-4o-mini",
            temperature=0.3,
            max_tokens=350,
            messages=[
                {
                    "role": "system",
                    "content": SYSTEM_PROMPT.format(
                        language="C++" if exercise and exercise.lang == "cpp" else "C", locale_name=LANG_NAME[locale]
                    ),
                },
                {"role": "user", "content": "\n\n".join(context)},
            ],
        )
        answer = (response.choices[0].message.content or "").strip()
    except Exception:  # network, quota or configuration problems: fall back to the local answer
        log.exception("AI tutor unavailable")
        return None
    if not answer or _looks_like_solution(answer, exercise):
        return None
    return answer[:3000]


def check_integrity(user: CurrentUser, course: str, message: str, locale: str) -> dict:
    """Classroom chatbot (no exercise open): same rule, same automatic incident."""
    if user.role != "student":
        raise ApiError(403, "students_only")
    classroom_access(user, course)
    ratelimit.enforce(user.id, "tutor")
    locale = locale if locale in ("es", "ca", "en") else "es"
    if not integrity.asks_for_solution(message):
        return {"blocked": False}
    integrity.file_incident(user, course, message)
    return {"blocked": True, "reply": integrity.REFUSAL[locale]}
