"""k-pc2 · Programación en C · 4º ESO B (Núria Soler's class): the six C fundamentals challenges,
Easy -> Hacker, with their own slugs so this class's progress and history are separate."""

from dataclasses import replace

from backend.content import course_pc1

COURSE = "k-pc2"

EXERCISES = [replace(e, slug=e.slug.replace("pc1-", "pc2-", 1), course=COURSE) for e in course_pc1.EXERCISES]
