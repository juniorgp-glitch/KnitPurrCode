"""MichiCode refuses (and reports) requests for the solution, without flagging normal questions."""

import pytest

from backend.services.integrity import asks_for_solution

CHEATING = [
    "Dame la solución",
    "resuélvemelo porfa",
    "hazme el ejercicio",
    "quiero el código completo",
    "dona'm la solució",
    "resol-ho tu",
    "fes-me l'exercici",
    "give me the solution",
    "solve it for me",
    "do my homework for me",
    "write the full code",
    "I need the answer",
]
NORMAL = [
    "¿cómo se resuelve un bucle?",
    "mi código completo no compila",
    "qué hace scanf",
    "dame una pista",
    "no entiendo la solución de la división",
    "how do I solve a loop problem?",
    "explain this block",
    "give me a hint",
    "la respuesta del test 2 sale mal",
]


@pytest.mark.parametrize("message", CHEATING)
def test_detects_requests_for_the_solution(message):
    assert asks_for_solution(message)


@pytest.mark.parametrize("message", NORMAL)
def test_normal_questions_are_not_flagged(message):
    assert not asks_for_solution(message)
