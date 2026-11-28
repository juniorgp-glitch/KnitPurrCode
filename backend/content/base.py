"""Exercise model. Expected outputs are computed by running the server-only reference solution
(so statements, tests and grading can never disagree). Students never receive solutions,
hidden inputs, hidden outputs or hints they haven't asked for.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from functools import cached_property

LEVELS = {1: "easy", 2: "normal", 3: "hard", 4: "extreme", 5: "expert", 6: "hacker"}


def L(es: str, ca: str, en: str) -> dict:  # noqa: N802 - short helper for localized text
    return {"es": es, "ca": ca, "en": en}


@dataclass
class Requirement:
    id: str
    kind: str
    label: dict
    params: dict = field(default_factory=dict)

    def spec(self) -> dict:
        return {"id": self.id, "kind": self.kind, **self.params}


def R(id: str, kind: str, label: dict, **params) -> Requirement:  # noqa: N802, A002
    return Requirement(id, kind, label, params)


@dataclass
class Exercise:
    slug: str
    course: str
    level: int
    lang: str
    title: dict
    statement: dict
    objectives: list[dict]
    concepts: list[str]
    starter: str
    solution: str
    inputs: list[str]
    hints: list[dict]
    requirements: list[Requirement] = field(default_factory=list)
    visible: int = 2
    minutes: int = 15

    @cached_property
    def tests(self) -> list[dict]:
        from backend.engine import run_code

        tests = []
        for i, stdin in enumerate(self.inputs):
            result = run_code(self.solution, self.lang, stdin)
            if not result["compile"]["ok"] or result["run"]["error"]:
                raise RuntimeError(f"Reference solution of {self.slug} fails on test {i}: {result}")
            tests.append({"stdin": stdin, "stdout": result["run"]["stdout"], "hidden": i >= self.visible})
        return tests

    def public(self) -> dict:
        """What a student may see: no solution, no hidden tests, no hints."""
        return {
            "slug": self.slug,
            "course": self.course,
            "level": self.level,
            "levelKey": LEVELS[self.level],
            "lang": self.lang,
            "title": self.title,
            "statement": self.statement,
            "objectives": self.objectives,
            "concepts": self.concepts,
            "starter": self.starter,
            "minutes": self.minutes,
            "examples": [{"stdin": t["stdin"], "stdout": t["stdout"]} for t in self.tests if not t["hidden"]],
            "hiddenTests": sum(1 for t in self.tests if t["hidden"]),
            "requirements": [{"id": r.id, "label": r.label} for r in self.requirements],
            "hintCount": len(self.hints),
        }

    def summary(self) -> dict:
        return {
            "slug": self.slug,
            "course": self.course,
            "level": self.level,
            "levelKey": LEVELS[self.level],
            "lang": self.lang,
            "title": self.title,
            "concepts": self.concepts,
            "minutes": self.minutes,
            "summary": self.statement,
            "requirements": [{"id": r.id, "label": r.label} for r in self.requirements],
        }
