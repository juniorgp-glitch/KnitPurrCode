"""Academic integrity: detect when a student asks MichiCode to solve the exercise for them, and file
an automatic incident (visible in the admin panel). Messages are checked on the server."""

from __future__ import annotations

import re
import unicodedata
from datetime import UTC, datetime, timedelta

from backend.core.security import CurrentUser
from backend.repositories.supabase_client import get_supabase

# Patterns over normalised text (lower case, no accents) in Spanish, Catalan and English
_PATTERNS = [
    # es: imperative requests for the answer (not questions like "¿cómo se resuelve un bucle?")
    r"\b(dame|dime|pasame|escribeme|hazme|mandame|ensename)\b.{0,30}\b(la solucion|la respuesta|el codigo (completo|entero|final|resuelto|bien))",
    r"\b(resuelvelo|resuelveme|resuelvemelo|solucionalo|solucioname|solucionamelo)\b",
    r"\b(resuelve|soluciona|haz|hazme|programa|escribe)( me)? (el|mi|este|todo el) (ejercicio|programa|desafio|reto)\b",
    r"\b(quiero|necesito) (la solucion|el codigo (completo|entero|resuelto))",
    # ca
    r"\b(dona'?m|digues'?m|passa'?m|escriu'?m|fes'?m)\b.{0,30}\b(la solucio|la resposta|el codi (complet|sencer|final))",
    r"\b(resol-ho|resol-me'?l|resol-m'ho|soluciona-ho|soluciona'?m-ho)\b",
    r"\b(resol|soluciona|fes|fes-me|programa|escriu)( me)? (l'|el |la |aquest |tot l')?(exercici|programa|desafiament|repte)\b",
    r"\b(vull|necessito) (la solucio|el codi (complet|sencer|resolt))",
    # en
    r"\b(give|send|show|tell|write)( me)?\b.{0,20}\b(the (solution|answer)|the (full|complete|whole|final) (code|program))",
    r"\bsolve (it|this|the (exercise|challenge|problem|task)) for me\b",
    r"\b(solve|do|write|finish) (my|the|this) (exercise|challenge|homework|task|program)( for me)?\b",
    r"\bdo (it|this) for me\b",
    r"\bi (want|need) the (solution|answer|full code|complete code)\b",
]
_REGEX = [re.compile(p) for p in _PATTERNS]


def normalise(text: str) -> str:
    text = unicodedata.normalize("NFD", text.lower())
    text = "".join(ch for ch in text if unicodedata.category(ch) != "Mn")
    return re.sub(r"\s+", " ", text.replace("’", "'"))


def asks_for_solution(message: str) -> bool:
    text = normalise(message or "")
    return any(r.search(text) for r in _REGEX)


REFUSAL = {
    "es": "¡Eso no se hace! 😾 No voy a resolverte el ejercicio: así no aprendes. He avisado al equipo con una incidencia. "
    "Pídeme una pista o pregúntame por un bloque y lo sacamos juntos.",
    "ca": "Això no es fa! 😾 No et resoldré l'exercici: així no aprens. He avisat l'equip amb una incidència. "
    "Demana'm una pista o pregunta'm per un bloc i ho traiem junts.",
    "en": "That's not allowed! 😾 I won't solve the exercise for you: you wouldn't learn. I've notified the team with an "
    "issue report. Ask me for a hint or about a block and we'll work it out together.",
}


def file_incident(user: CurrentUser, context: str, message: str, category: str = "integrity") -> bool:
    """Create the automatic incident (at most one per student and context per hour). True if created."""
    db = get_supabase()
    since = (datetime.now(UTC) - timedelta(hours=1)).isoformat()
    page = f"MichiCode · {context}"[:300]
    recent = (
        db.table("incidents")
        .select("id")
        .eq("reporter_id", user.id)
        .eq("category", category)
        .eq("page", page)
        .gte("created_at", since)
        .limit(1)
        .execute()
        .data
    )
    if recent:
        return False
    db.table("incidents").insert(
        {
            "reporter_id": user.id,
            "reporter_name": user.name or user.email,
            "reporter_role": user.role,
            "category": category,
            "source": "michicode",
            "description": (
                f"MichiCode: el alumno pidió que le resolvieran el ejercicio. Mensaje: «{message.strip()[:600]}»"
                if category == "integrity"
                else f"MichiCode bloqueó un mensaje peligroso o malintencionado. Mensaje: «{message.strip()[:600]}»"
            ),
            "page": page,
        }
    ).execute()
    return True
