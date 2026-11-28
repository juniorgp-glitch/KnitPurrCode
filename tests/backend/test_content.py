"""Every exercise must be solvable by its reference solution, never by its starter (except
pure-output warm-ups), and expose nothing secret through its public view."""

import pytest

from backend.content.base import LEVELS
from backend.content.catalog import COURSE_LANG, all_exercises, for_course
from backend.engine import evaluate

EXERCISES = all_exercises()


def test_six_levels_per_course():
    for course in COURSE_LANG:
        levels = [e.level for e in for_course(course)]
        assert levels == list(LEVELS), course


@pytest.mark.parametrize("exercise", EXERCISES, ids=lambda e: e.slug)
def test_reference_solution_passes(exercise):
    result = evaluate(exercise.solution, exercise.lang, exercise.tests, [r.spec() for r in exercise.requirements])
    assert result["passed"], result


@pytest.mark.parametrize("exercise", EXERCISES, ids=lambda e: e.slug)
def test_starter_does_not_pass(exercise):
    result = evaluate(exercise.starter, exercise.lang, exercise.tests, [r.spec() for r in exercise.requirements])
    assert not result["passed"]


@pytest.mark.parametrize("exercise", EXERCISES, ids=lambda e: e.slug)
def test_public_view_hides_secrets(exercise):
    public = exercise.public()
    text = str(public)
    assert "solution" not in public
    assert exercise.solution not in text
    hidden = [t for t in exercise.tests if t["hidden"]]
    assert len(public["examples"]) + len(hidden) == len(exercise.tests)
    assert public["hiddenTests"] == len(hidden) and hidden, "each exercise needs hidden tests"
    assert len(exercise.hints) == 3 and "hints" not in public
    for field in ("title", "statement"):
        assert set(public[field]) == {"es", "ca", "en"}
