"""Exercise catalogue: six challenges per course, one per difficulty level
(easy, normal, hard, extreme, expert, hacker)."""

from backend.content import course_art, course_ini, course_log2, course_mak, course_pc1, course_rob, course_vivo
from backend.content.base import Exercise

COURSE_LANG = {"k-pc1": "c", "k-log2": "c", "k-rob": "cpp", "k-art": "c", "k-ini": "cpp", "k-mak": "c", "k-vivo": "c"}

_ALL: list[Exercise] = [
    *course_pc1.EXERCISES,
    *course_log2.EXERCISES,
    *course_rob.EXERCISES,
    *course_art.EXERCISES,
    *course_ini.EXERCISES,
    *course_mak.EXERCISES,
    *course_vivo.EXERCISES,
]
_BY_SLUG = {e.slug: e for e in _ALL}


def get(slug: str) -> Exercise | None:
    return _BY_SLUG.get(slug)


def for_course(course: str) -> list[Exercise]:
    return sorted((e for e in _ALL if e.course == course), key=lambda e: e.level)


def all_exercises() -> list[Exercise]:
    return list(_ALL)


def hacker_slugs(courses: list[str]) -> set[str]:
    return {e.slug for e in _ALL if e.course in courses and e.level == 6}


def challenge_slugs(courses: list[str]) -> set[str]:
    return {e.slug for e in _ALL if e.course in courses}
