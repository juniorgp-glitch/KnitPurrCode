"""k-vivo · Aula en directo: the teacher/student pair used to try real-time supervision.
Same six challenges as k-pc1 (Easy -> Hacker), with their own slugs so progress is separate."""

from dataclasses import replace

from backend.content import course_pc1

COURSE = "k-vivo"

EXERCISES = [replace(e, slug=e.slug.replace("pc1-", "viv-", 1), course=COURSE) for e in course_pc1.EXERCISES]
