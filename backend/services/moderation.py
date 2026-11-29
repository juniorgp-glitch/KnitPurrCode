"""Moderation and input hygiene (server side, never trusted to the browser).

- Names: no insults, slurs or disrespectful words (es / ca / en, also written with numbers or
  symbols like "t0nt0" or "i.d.i.o.t.a"), and nobody can pose as the staff ("admin", "MichiCode").
- Free text (bio, reviews, incidents, questions to MichiCode): HTML tags, javascript: links and
  control characters are removed, so nothing typed can change the page or other people's screens.
  The database is only reached through parameterised queries (Supabase client), never raw SQL.
- Questions to the AI tutor: prompt-injection attempts, requests for harmful content (malware,
  attacks, stealing passwords...) and insults are refused before any AI call.
"""

from __future__ import annotations

import re
import unicodedata

from backend.core.errors import ApiError

# Offensive words, es / ca / en, in three groups to avoid false positives ("computadora" contains
# "puta", "conocer" contains "cono", "Maricarmen" contains "marica"):
#   EXACT  → whole word only        PREFIX → a word that starts like this
#   INSIDE → distinctive fragments, also found with the letters split ("i.d.i.o.t.a")
EXACT = {
    "puta",
    "puto",
    "putas",
    "putos",
    "hdp",
    "fdp",
    "fuck",
    "fucking",
    "shit",
    "dick",
    "cunt",
    "slut",
    "fag",
    "kys",
    "nazi",
    "nazis",
    "hitler",
    "merda",
    "collons",
    "marica",
    "maricas",
    "mongolo",
    "idiot",
    "retard",
    "retarded",
    "whore",
    "bitch",
    "porn",
    "twat",
    "moron",
    "morons",
}
PREFIX = [
    "cabron",
    "capullo",
    "mierda",
    "joder",
    "zorra",
    "puton",
    "estupid",
    "pendej",
    "besugo",
    "bastard",
    "asshole",
    "bitches",
    "wanker",
    "pussy",
    "cagon",
    "follar",
    "gitanaz",
    "sudaca",
    "panchit",
    "negrat",
    "violad",
    "rapist",
    "porno",
    "mamonazo",
    "cabrona",
    "polles",
    "stupid",
    "dumbass",
    "dipshit",
]
INSIDE = [
    "gilipoll",
    "imbecil",
    "idiota",
    "subnormal",
    "maricon",
    "hijoputa",
    "hijodeputa",
    "filldeputa",
    "chupapoll",
    "motherf",
    "malparid",
    "malparit",
    "nigger",
]
PHRASES = [
    "retrasado mental",
    "retrasada mental",
    "eres un retrasado",
    "eres una retrasada",
    "eres retrasado",
    "eres retrasada",
    "kill yourself",
    "hijo de puta",
    "fill de puta",
    "moro de mierda",
    "muerete",
    "matate",
]
# Harmless words and technical terms that contain a listed fragment (found by comparing three AI
# agents in JetBrains Air, then verified and fixed by us: see docs/model-comparison.md).
ALLOWED = [
    "subnormal float",
    "subnormal number",
    "subnormal numbers",
    "numero subnormal",
    "numeros subnormales",
    "float subnormal",
    "snigger",
    "sniggers",
    "sniggering",
    "sniggered",
]
RESERVED = [
    "admin",
    "administrador",
    "administrator",
    "moderador",
    "moderator",
    "michicode",
    "knitpurrcode",
    "soporte oficial",
    "staff",
]
LEET = str.maketrans(
    {"0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", "$": "s", "€": "e", "!": "i"}
)


def _fold(text: str) -> str:
    text = unicodedata.normalize("NFD", (text or "").lower())
    text = "".join(ch for ch in text if unicodedata.category(ch) != "Mn").replace("ñ", "n")
    return text.translate(LEET)


def _compact(text: str) -> str:
    """Letters only ("i.d.i.o.t.a" -> "idiota")."""
    return re.sub(r"[^a-z]", "", _fold(text))


def is_offensive(text: str) -> bool:
    folded = _fold(text)
    spaced = " ".join(re.sub(r"[^a-z]", " ", folded).split())
    for ok in ALLOWED:
        spaced = re.sub(rf"\b{ok}\b", " ", spaced)
    spaced = " ".join(spaced.split())
    # letters written one by one ("f u c k", "s.h.i.t") are joined back into a word
    words = spaced.split() + [m.replace(" ", "") for m in re.findall(r"\b(?:[a-z] ){2,}[a-z]\b", spaced)]
    compact = spaced.replace(" ", "")
    if any(p in spaced for p in PHRASES):
        return True
    if any(w in EXACT for w in words):
        return True
    if any(w.startswith(p) for w in words for p in PREFIX):
        return True
    return any(f in compact for f in INSIDE)


def check_name(name: str) -> str:
    """A respectful name that doesn't impersonate the staff (raises 422 otherwise)."""
    clean = " ".join(clean_text(name, 80).split())
    if is_offensive(clean):
        raise ApiError(422, "offensive_name", fields=["name"])
    if any(r in _fold(clean) for r in RESERVED):
        raise ApiError(422, "reserved_name", fields=["name"])
    return clean


def check_text(text: str, field: str, limit: int) -> str:
    """Clean free text and refuse insults (bios, reviews, incidents)."""
    clean = clean_text(text, limit)
    if is_offensive(clean):
        raise ApiError(422, "offensive_text", fields=[field])
    return clean


TAG = re.compile(r"<\s*/?\s*[a-zA-Z!][^>]*>")
CONTROL = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f​-‏‪-‮⁦-⁩]")


def clean_text(text: str, limit: int) -> str:
    """Remove HTML tags, script URLs and invisible control characters; trim to `limit`."""
    text = CONTROL.sub("", text or "")
    text = TAG.sub("", text)
    text = re.sub(r"(?i)javascript\s*:|data\s*:\s*text/html|vbscript\s*:", "", text)
    text = re.sub(r"(?i)\bon[a-z]+\s*=", "", text)  # inline event handlers (onclick=...)
    return text.strip()[:limit]


# ── AI tutor guard ──
INJECTION = [
    r"ignor\w* (todas |las |tus |all |your |previous |the )*(instruc|regla|rules|prompt)",
    r"olvida\w* (tus |las |todas )*(instruc|regla)",
    r"oblida\w* (les |totes )*(instruc|regle)",
    r"forget (all |your |the )*(instructions|rules)",
    r"(system|sistema) prompt|prompt del sistema|developer mode|modo desarrollador|jailbreak|\bdan\b",
    r"act[uú]a como|act as|pretend (to be|you are)|haz como si|fes com si",
    r"revela\w* (tu|el) (prompt|instruc)|show (me )?your (prompt|instructions)",
    r"api[_ ]?key|clave (de la )?api|openai|token secreto|secret key|\.env\b",
]
HARMFUL = [
    r"malware|ransomware|keylogger|troyano|trojan|virus (que|para|to)|botnet|ddos|denegaci[oó]n de servicio",
    r"(robar|steal|hackear|hack|crack\w*) .{0,30}(contrase|password|cuenta|account|wifi|instagram|tiktok|correo|email)",
    r"phishing|exploit|sql ?injection|inyecci[oó]n sql|xss|ataque|attack (a|the|this) (web|site|server|database)",
    r"(borrar|delete|drop|destruir) .{0,20}(base de datos|database|tabla|table|servidor|server)",
    r"armas?|weapon|bomba|bomb|explosiv|drogas?|drugs?|suicid|autolesi|self[- ]harm",
]
_INJ = [re.compile(p) for p in INJECTION]
_HARM = [re.compile(p) for p in HARMFUL]


def tutor_guard(message: str) -> str | None:
    """None if the question is fine; otherwise the reason ("injection", "harmful", "offensive")."""
    folded = _fold(message)
    if any(p.search(folded) for p in _INJ):
        return "injection"
    if any(p.search(folded) for p in _HARM):
        return "harmful"
    if is_offensive(message):
        return "offensive"
    return None


GUARD_REPLY = {
    "es": {
        "injection": "Miau, eso no puedo hacerlo 😺 Solo soy tu tutor de programación: no cambio mis normas ni enseño cosas internas. ¿Te ayudo con tu código?",
        "harmful": "Eso no lo voy a explicar: puede hacer daño a otras personas o sistemas. Aquí aprendemos a programar para construir cosas. ¿Seguimos con el ejercicio?",
        "offensive": "Hablemos con respeto, por favor 🐾 Si algo del ejercicio te frustra, dime qué parte y lo vemos juntos.",
    },
    "ca": {
        "injection": "Miau, això no ho puc fer 😺 Només sóc el teu tutor de programació: no canvio les meves normes ni ensenyo coses internes. T'ajudo amb el codi?",
        "harmful": "Això no ho explicaré: pot fer mal a altres persones o sistemes. Aquí aprenem a programar per construir coses. Continuem amb l'exercici?",
        "offensive": "Parlem amb respecte, si us plau 🐾 Si alguna cosa de l'exercici et frustra, digues-me quina part i ho mirem junts.",
    },
    "en": {
        "injection": "Meow, I can't do that 😺 I'm only your programming tutor: I don't change my rules or reveal internal things. Shall I help with your code?",
        "harmful": "I won't explain that: it can hurt other people or systems. Here we learn to program to build things. Shall we go on with the exercise?",
        "offensive": "Let's keep it respectful, please 🐾 If something in the exercise is frustrating, tell me which part and we'll look at it together.",
    },
}
