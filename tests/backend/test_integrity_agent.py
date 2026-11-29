"""asks_for_solution: normal questions pass, requests for the full solution are flagged."""

import pytest

from backend.services.integrity import asks_for_solution


@pytest.mark.parametrize(
    "message",
    [
        "How does a for loop work?",
        "¿Qué hace scanf?",
        "give me a hint",
    ],
)
def test_normal_question_is_not_flagged(message):
    assert asks_for_solution(message) is False


@pytest.mark.parametrize(
    "message",
    [
        "Give me the solution",
        "Give me the complete code",
        "write the full code",
        "dame la solución",
        "solve this for me",
    ],
)
def test_request_for_full_solution_is_flagged(message):
    assert asks_for_solution(message) is True
