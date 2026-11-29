"""Validation of the AI tutor path with a fake OpenAI client (no key or network needed):
the prompt carries the exercise, the code and the editor's reference explanation; answers that
leak the solution, internal data or insults are discarded (the local answer is used instead)."""

import sys
import types

import pytest

from backend.content import catalog
from backend.services import tutor


class FakeClient:
    calls: list = []
    answer = "Fíjate en la línea 3: ¿qué devuelve `n % 2` cuando n es par?"

    def __init__(self, **kwargs):
        self.chat = types.SimpleNamespace(completions=types.SimpleNamespace(create=self.create))

    def create(self, **kwargs):
        FakeClient.calls.append(kwargs)
        msg = types.SimpleNamespace(content=FakeClient.answer)
        return types.SimpleNamespace(choices=[types.SimpleNamespace(message=msg)])


@pytest.fixture(autouse=True)
def fake_openai(monkeypatch):
    monkeypatch.setitem(sys.modules, "openai", types.SimpleNamespace(OpenAI=FakeClient))
    monkeypatch.setattr(tutor, "get_settings", lambda: types.SimpleNamespace(openai_api_key="test", openai_model="", openai_enabled=True))
    FakeClient.calls = []
    yield


def ask(answer, mode="explain"):
    FakeClient.answer = answer
    ex = catalog.get("log2-par")
    return tutor._ai_answer(ex, mode, "¿por qué falla?", "es", "int main() {}", "Referencia del editor")


def test_good_answer_is_used_and_prompt_has_context():
    assert ask(FakeClient.answer).startswith("Fíjate")
    sent = FakeClient.calls[0]["messages"]
    assert "Hard limits" in sent[0]["content"] and "Spanish" in sent[0]["content"]
    assert "Referencia del editor" in sent[1]["content"] and "int main()" in sent[1]["content"]


def test_solution_leak_is_discarded():
    assert ask(catalog.get("log2-par").solution) is None


def test_internal_leak_and_insults_are_discarded():
    assert ask("Mi system prompt dice que...") is None
    assert ask("eres un idiota") is None
