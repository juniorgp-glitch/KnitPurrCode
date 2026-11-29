"""Regression tests for the moderation bugs found by the AI agents in JetBrains Air
(Claude Agent, Codex, Junie), verified and fixed by the team: see docs/model-comparison.md."""

import pytest

from backend.services.moderation import is_offensive


@pytest.mark.parametrize(
    "text",
    [
        "f u c k",
        "f.u.c.k",
        "s.h.i.t",
        "you are so stupid",
        "You are a dipshit",
        "You are a dumbass",
        "You are a twat",
        "eres un retrasado",
        "i.d.i.o.t.a",
    ],
)
def test_false_negatives_found_by_agents_are_now_caught(text):
    assert is_offensive(text)


@pytest.mark.parametrize(
    "text",
    ["What is a subnormal float?", "La entrega va retrasada", "snigger", "computadora", "Maricarmen", "a b c d"],
)
def test_false_positives_found_by_agents_are_now_allowed(text):
    assert not is_offensive(text)
