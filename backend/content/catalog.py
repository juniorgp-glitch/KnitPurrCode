"""Exercise catalogue: six challenges per course, one per difficulty level
(easy, normal, hard, extreme, expert, hacker)."""

from backend.content import (
    course_arr,
    course_art,
    course_fun,
    course_ini,
    course_js,
    course_log2,
    course_mak,
    course_pc1,
    course_pc2,
    course_py,
    course_rob,
    course_txt,
)
from backend.content.base import Exercise

COURSE_LANG = {
    "k-pc1": "c",
    "k-log2": "c",
    "k-rob": "cpp",
    "k-art": "c",
    "k-ini": "cpp",
    "k-mak": "c",
    "k-pc2": "c",
    "k-txt": "c",
    "k-arr": "c",
    "k-fun": "cpp",
}

_ALL: list[Exercise] = [
    *course_pc1.EXERCISES,
    *course_log2.EXERCISES,
    *course_rob.EXERCISES,
    *course_art.EXERCISES,
    *course_ini.EXERCISES,
    *course_mak.EXERCISES,
    *course_pc2.EXERCISES,
    *course_txt.EXERCISES,
    *course_arr.EXERCISES,
    *course_fun.EXERCISES,
    *course_py.EXERCISES,
    *course_js.EXERCISES,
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
