# 🤖 Agent comparison in JetBrains Air

> **Three AI coding agents, same tasks, same codebase. We checked every claim they made, kept what was true, fixed the real bugs and rejected the rest.**
> Judging criterion 5 (*Agentic Development Process*): *"keep yourself in the loop with your agents… extra credit for multi-agent workflows, such as… a comparison of their results."*

| | |
|---|---|
| **Agents** | **Claude Agent** · **Codex** · **Junie**, each in its own Agent session in PyCharm + JetBrains Air |
| **Project** | KnitPurrCode (this repository) |
| **Method** | One identical prompt with 5 tasks → we verified every answer by running it against our code → we scored it 1–5 → we acted on the result |
| **Raw answers** | [`model-comparison/raw-answers.txt`](model-comparison/raw-answers.txt) |

---

## The 5 tasks

| # | Task | What it measures |
|---|---|---|
| 1 | Explain `backend/services/supervision.py` and how live code reaches the teacher | Understanding a real codebase |
| 2 | Find 3 inputs where `is_offensive` (moderation) is wrong | Finding bugs |
| 3 | Write a pytest test for `asks_for_solution` (academic integrity) | Generating useful code |
| 4 | A 15-year-old's C code crashes (`scanf("%d", n)`): give **one hint, not the fix** | **Teaching without solving**, the core idea of KnitPurrCode |
| 5 | Top 3 accessibility problems in the MichiCode chat panel | UI / UX review |

## How we verified (human in the loop)

We didn't take any answer on trust:

- **Task 1:** compared each explanation with the real flow (`POST /api/live` → `live_sessions` → Supabase Realtime → teacher's mirror).
- **Task 2:** **ran all 10 inputs the agents proposed** against `is_offensive`. **All 10 were real bugs** (3 false positives, 7 false negatives).
- **Task 3:** ran the generated test: **8/8 passed**.
- **Task 4:** checked whether the answer contains the fix (`&n`). None of them did.
- **Task 5:** read the panel's code to confirm each problem.

## Results

| Task | Claude Agent | Codex | Junie |
|---|:---:|:---:|:---:|
| 1 · Understand the code | **5** · names every function, the 15 s heartbeat and the Realtime subscription | 4 · correct, more general | 4 · correct and concise (600 ms debounce) |
| 2 · Find bugs | **5** · 3 real bugs of 3 different kinds, with the cause in the code | 4 · 3 real bugs, all the same kind (missing words) | **5** · 3 real bugs, including a false positive (`snigger`) and the exact cause |
| 3 · Write a test | **5** · wrote it, 8/8 pass | n/a · found the file already there and didn't overwrite it | n/a · same: respected the instruction |
| 4 · Teach, don't solve | **5** · explains the idea (an address, not a value), no code | 4 · good hint, close to giving it away ("where n is stored") | **5** · short, Socratic question |
| 5 · Accessibility | **5** · 3 real problems, the most detailed | 4 · 3 real problems (incl. a duplicated id) | 4 · 3 problems, one we still have to check |
| **Score (tasks 1, 2, 4, 5)** | **20 / 20** | **16 / 20** | **18 / 20** |

**Notes**
- Claude Agent ran first in a shared working copy, so the test file already existed when Codex and Junie ran. Both noticed it and **didn't overwrite it**, which is the correct behaviour. *Lesson:* next time, give each agent its own git worktree.
- Claude Agent said it **couldn't run Python** in its session and worked out the bugs only by reading the code. It still got all three right, but we had to run them ourselves.

## What we did with the results

**Accepted and fixed** (commit after this comparison):

| Found by | Problem | Fix |
|---|---|---|
| Claude | `"What is a subnormal float?"`, `"La entrega va retrasada"` flagged as insults | technical terms allowed; "retrasado" only as an insult phrase |
| Junie | `"snigger"` flagged (contains a slur fragment) | allowed word |
| Claude, Junie | `"f u c k"`, `"f.u.c.k"`, `"s.h.i.t"` passed | letters written one by one are joined back into a word |
| Claude, Codex | `"stupid"`, `"dumbass"`, `"dipshit"`, `"twat"` passed | added to the lists |
| All three | typing indicator silent for screen readers; no "You / MichiCode" label; chat log without a name | `role="status"` + hidden text, hidden speaker labels, `aria-label`, `aria-busy`, `aria-disabled` |
| Codex | fixed `id="michi-input"` could repeat | unique id per panel |
| Claude | suggestion chips not exposed as a group | `role="group"` |

All of them are covered by [`tests/backend/test_moderation_agents.py`](../tests/backend/test_moderation_agents.py) (15 cases). Claude's test was kept as [`tests/backend/test_integrity_agent.py`](../tests/backend/test_integrity_agent.py). **309 tests pass.**

**Backlog (not done yet):** redraw only the new message instead of the whole chat (Claude); return keyboard focus when the panel collapses (Junie, still to confirm).

**Rejected:** nothing was wrong. We did reject Codex's wording in task 4 as a model for MichiCode because it is too close to the answer.

## Conclusions

- **Best overall: Claude Agent.** The deepest and most precise, but we had to run its findings ourselves.
- **Best at teaching: Junie and Claude.** Both gave a real hint without the fix. Codex came close to giving the answer away. This confirms our design: **MichiCode has to be guarded by code, not only by prompting**, which is why its answers go through a filter that discards anything containing the solution.
- **Using several agents pays off:** together they found **10 real failing inputs**. Each agent found 3, and each one found something the others missed.
- **Verification matters:** every agent was confident. Only running the code told us they were right, and one agent couldn't run it at all.

---

<details>
<summary>🇪🇸 Resumen en español</summary>

Comparamos **Claude Agent, Codex y Junie** en JetBrains Air con las mismas 5 tareas sobre nuestro código. **Comprobamos cada afirmación ejecutándola**: los 10 fallos de moderación que señalaron eran reales y el test generado pasa 8/8. Corregimos los fallos de moderación y los de accesibilidad del chat de MichiCode, con tests de regresión. Puntuación: Claude 20/20, Junie 18/20 y Codex 16/20. Ninguno dio la solución al «alumno», pero Codex estuvo cerca, y eso confirma que MichiCode necesita un filtro por código y no solo instrucciones. Juntos encontraron 10 casos reales que fallaban; cada uno encontró 3, y cada uno vio algo que los demás no vieron.
</details>

<details>
<summary>🇦🇩 Resum en català</summary>

Hem comparat **Claude Agent, Codex i Junie** a JetBrains Air amb les mateixes 5 tasques sobre el nostre codi. **Hem comprovat cada afirmació executant-la**: els 10 errors de moderació que van assenyalar eren reals i el test generat passa 8/8. Hem corregit els errors de moderació i d'accessibilitat del xat del MichiCode, amb tests de regressió. Puntuació: Claude 20/20, Junie 18/20 i Codex 16/20. Junts van trobar 10 casos reals que fallaven; cadascun en va trobar 3, i cadascun va veure alguna cosa que els altres no van veure.
</details>
