<div align="center">

# 🧶🐱 KnitPurrCode

**Programming is like knitting: stitch by stitch, with your teacher by your side.**

🌐 **Live:** https://knitpurrcode.vercel.app · 🏆 HackEPS 2026 · JetBrains challenge "No code / Low code"

<a href="docs/media/knitpurrcode-demo.mp4"><img src="docs/media/demo-poster.jpg" alt="KnitPurrCode demo video: the block editor, MichiCode, the teacher's live view, the debugger and versions" width="760"></a>

**▶ [Watch the demo video (1:41)](docs/media/knitpurrcode-demo.mp4)** · the block editor, MichiCode, the teacher's live view, the debugger and git-style versions, recorded on the real app.<br>
<sub>Music: an original track synthesized for this video, free to reuse.</sub>

[English](#-english) · [Español](#-español) · [Català](#-català)

</div>

---

## 🇬🇧 English

### The idea
KnitPurrCode is a virtual classroom (Moodle-style) where secondary and vocational students learn to program with **yarn-shaped blocks** that are, at every moment, real code. The teacher is **in the loop**: they watch each student's screen live, compare every submitted version git-style and get a class assistant built on real data. Our AI tutor, **MichiCode**, a crocheting cat, **teaches without solving**.

### What it does
- **Block editor ⇄ code, in 4 languages:** C, C++, **Python** and **JavaScript** share the same blocks, colours and tools. Blocks sit freely on the board and are tied to the program with a **yarn thread**; nested blocks braid their strand into the parent's. Errors are shown as **knots**.
- **Run it for real:** an interactive **terminal** (type the input while the program runs), automatic grading with hidden tests, and a **step-by-step debugger** (breakpoints, F5 / F10 / F11 / Shift+F11, variables, call stack).
- **MichiCode, the tutor:** contextual explanations of the selected block or error, progressive hints (never the solution), code review. If a student asks for the solution, an angry MichiCode appears and an integrity incident is filed.
- **Teacher in the loop:** red **"Online"** button with the students coding right now; one click opens a **live mirror of the student's screen**, with new lines highlighted in green. **Git-style version history** with the diff against the previous version. A **teacher assistant** answers "who is stuck?", "most common errors", "how is Nil doing?" from real data.
- **Motivation:** achievements from Easy to Hacker, **MichiCoins** (paw-print coins earned only through achievements) and a cosmetics shop. A guided first-time tutorial, **"Run a test"**, with MichiCode as the teacher.
- **12 classes, 72 original challenges** (six difficulty levels each), content, assignments, mock exams, forum and projects. Spanish, Catalan and English. Light and dark theme.

### How it works
```
Browser (vanilla JS, ES modules) ──HTTP──▶ FastAPI on Vercel ──▶ Supabase (Postgres + Auth)
        ▲                                                            │
        └──────────────── Supabase Realtime (WebSocket) ◀────────────┘
```
- **Own code engine** (`backend/engine/`): C / C++ lexer, parser, checker and interpreter; Python and JavaScript are only *parsed* (Python `ast`, `esprima`) into the same block tree and run by a sandboxed dynamic interpreter. Step, output and recursion limits; no files, no network.
- **Live view:** the student's editor sends its state (code, view, selection) to `POST /api/live` (debounced, plus a 15 s heartbeat). The server compiles it, stores it in `live_sessions`, and **Supabase Realtime** pushes the change only to that classroom's teacher (**Row Level Security**).
- **Grading:** reference solutions live only on the server; expected outputs are computed from them and hidden tests never reach the browser.
- **Security:** moderation of names and texts (insults, slurs, impersonation; HTML / script stripped), AI guard against prompt injection and harmful requests with output checks, rate limits stored in Postgres, Content-Security-Policy and hardening headers, parameterised queries only.

### Backend architecture
```mermaid
flowchart LR
  subgraph Browser["🌐 Browser · vanilla JS"]
    S["👩‍🎓 Student<br/>yarn block editor"]
    T["👩‍🏫 Teacher<br/>live mirror · versions"]
  end
  subgraph API["⚡ FastAPI on Vercel · backend/"]
    R["api/routes<br/>auth · learning · supervision"]
    SV["services<br/>coursework · supervision · tutor<br/>moderation · integrity · rewards"]
    E["engine<br/>C/C++ lexer · parser · interpreter<br/>Python / JS parser · sandbox · debugger"]
    RP["repositories"]
  end
  subgraph DB["🗄️ Supabase"]
    PG[("Postgres + RLS<br/>live_sessions · submissions")]
    RT["Realtime"]
    AU["Auth"]
  end
  AI["🤖 OpenAI<br/>(optional)"]
  S -- "POST /api/live · /run · /submit" --> R
  T -- "GET /api/teacher/*" --> R
  R --> SV
  SV --> E
  SV --> RP
  SV -- "guarded tutor" --> AI
  RP --> PG
  R --> AU
  PG --> RT
  RT -- "WebSocket · only that class's teacher" --> T
```
### Demo accounts (password `Demo1234`)
| Role | Account |
|---|---|
| Teacher | `marta.vidal@knitpurrcode.com` · `nuria.soler@knitpurrcode.com` |
| Student | `aina.costa@knitpurrcode.com` · `pol.roca@knitpurrcode.com` |
| Technician (incidents panel) | `tecnico@knitpurrcode.com` |

Each browser tab is its own session: open the teacher in one tab and the student in another to see the live view.

### Run locally
```bash
cp .env.example .env                  # then fill in the values (see the comments inside)
uv sync                               # Python 3.12+ environment from uv.lock
npx supabase db push                  # migrations (needs SUPABASE_ACCESS_TOKEN)
uv run python scripts/seed_demo.py    # demo schools, classes and accounts
uv run python scripts/seed_history.py # multi-version submissions for the teachers
uv run uvicorn backend.main:app --reload
uv run pytest && uv run ruff check .  # 280+ tests
```
Environment: every variable is documented in [`.env.example`](.env.example) (`.env` is git-ignored): `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY` (backend only), optional `OPENAI_API_KEY` / `OPENAI_MODEL` (in-app AI only), `SUPABASE_ACCESS_TOKEN` and `DEMO_ADMIN_PASSWORD` (local tooling only).

### How we built it
We built KnitPurrCode in **PyCharm with JetBrains Air**, running AI coding agents side by side, each on a different part of the project, while we reviewed, steered and rejected their changes. The OpenAI key provided by the organizers is used **only** for the in-app AI features.

**Agent comparison:** we gave Claude Agent, Codex and Junie the same 5 tasks on this codebase, ran every claim they made against our code, and fixed the real bugs they found (moderation and accessibility), with regression tests. Full report: [docs/model-comparison.md](docs/model-comparison.md).

### Future
- 📱 **Mobile and desktop apps** (Android, iOS, Windows / macOS) built on the same backend, with offline practice.
- 🧠 Deeper AI tutoring with session memory across exercises and class-wide error patterns for teachers.
- 🔌 JetBrains IDE plugin to move from blocks to a real IDE, and more languages (Java, Kotlin).
- 🏫 Real school onboarding: teacher-created challenges, rubrics and LMS integration.

---

## 🇪🇸 Español

▶ **[Vídeo de demostración (1:41)](docs/media/knitpurrcode-demo.mp4)**: editor de bloques, MichiCode, el profe en directo, depurador y versiones, grabado en la app real.

### La idea
KnitPurrCode es un aula virtual (tipo Moodle) donde alumnos de ESO, Bachillerato y FP aprenden a programar con **bloques en forma de hilo de lana** que son, en todo momento, código real. El profesor está **dentro del proceso**: ve la pantalla de cada alumno en directo, compara cada versión entregada como en git y tiene un asistente con los datos reales de su clase. Nuestro tutor de IA, **MichiCode**, un gato que teje, **enseña sin resolver**.

### Qué hace
- **Bloques ⇄ código, en 4 lenguajes:** C, C++, **Python** y **JavaScript** comparten bloques, colores y herramientas. Los bloques se colocan libremente y se **atan con un hilo de lana**; los anidados se trenzan con el del bloque padre. Los errores se muestran como **nudos**.
- **Se ejecuta de verdad:** **terminal interactivo** (escribes la entrada mientras el programa se ejecuta), corrección automática con pruebas ocultas y **depurador paso a paso** (breakpoints, F5 / F10 / F11 / Mayús+F11, variables y pila de llamadas).
- **MichiCode, el tutor:** explica el bloque o el error, da pistas progresivas (nunca la solución) y revisa el código. Si un alumno pide la solución, aparece MichiCode enfadado y se crea una incidencia.
- **El profe dentro del proceso:** botón rojo **«En línea»** con los alumnos que programan ahora; un clic abre la **pantalla del alumno en directo**, con las líneas nuevas en verde. **Historial de versiones tipo git** con las diferencias respecto a la versión anterior. Un **asistente del profesor** responde «¿quién está atascado?», «errores más comunes» o «¿cómo va Nil?» con datos reales.
- **Motivación:** logros de Fácil a Hacker, **MichiCoins** (monedas con huella de gato que solo se ganan con logros) y una tienda de aspectos. Tutorial guiado **«Run a test»** con MichiCode de profe.
- **12 clases y 72 desafíos originales** (seis niveles cada una), temas, tareas, simulacros, foro y proyectos. Español, catalán e inglés. Tema claro y oscuro.

### Cómo funciona
- **Motor propio** (`backend/engine/`): lexer, parser, verificador e intérprete de C / C++; Python y JavaScript solo se *analizan* (con `ast` y `esprima`) al mismo árbol de bloques y los ejecuta un intérprete dinámico aislado. Límites de pasos, salida y recursión; sin archivos ni red.
- **Directo:** el editor del alumno envía su estado a `POST /api/live` (con espera tras teclear y un latido cada 15 s). El servidor lo compila, lo guarda en `live_sessions` y **Supabase Realtime** lo envía solo al profesor de esa aula (**Row Level Security**).
- **Corrección:** las soluciones de referencia solo existen en el servidor; las pruebas ocultas nunca llegan al navegador.
- **Comparación de agentes:** Claude Agent, Codex y Junie hicieron las mismas 5 tareas en JetBrains Air; comprobamos cada respuesta y corregimos los fallos reales ([informe](docs/model-comparison.md)).
- **Seguridad:** moderación de nombres y textos, filtro de la IA contra la manipulación y peticiones dañinas con revisión de sus respuestas, límites de uso en Postgres, CSP y cabeceras de seguridad, consultas parametrizadas.

### Cuentas de demostración (contraseña `Demo1234`)
Profesoras: `marta.vidal@knitpurrcode.com`, `nuria.soler@knitpurrcode.com` · Alumnos: `aina.costa@knitpurrcode.com`, `pol.roca@knitpurrcode.com` · Técnico: `tecnico@knitpurrcode.com`. Cada pestaña es una sesión: abre al profe en una y al alumno en otra para ver el directo.

### Futuro
- 📱 **App móvil y de escritorio** (Android, iOS, Windows / macOS) sobre el mismo backend, con práctica sin conexión.
- 🧠 Tutoría con IA con memoria entre ejercicios y patrones de error de toda la clase para el profesorado.
- 🔌 Plugin para los IDE de JetBrains para pasar de los bloques a un IDE real, y más lenguajes (Java, Kotlin).
- 🏫 Puesta en marcha en centros reales: desafíos creados por el profesorado, rúbricas e integración con plataformas educativas.

---

## 🇦🇩 Català

▶ **[Vídeo de demostració (1:41)](docs/media/knitpurrcode-demo.mp4)**: editor de blocs, MichiCode, el professorat en directe, depurador i versions, gravat a l'app real.

### La idea
KnitPurrCode és una aula virtual (tipus Moodle) on alumnes d'ESO, Batxillerat i FP aprenen a programar amb **blocs en forma de fil de llana** que són, en tot moment, codi real. El professor és **dins del procés**: veu la pantalla de cada alumne en directe, compara cada versió lliurada com a git i té un assistent amb les dades reals de la seva classe. El nostre tutor d'IA, **MichiCode**, un gat que teixeix, **ensenya sense resoldre**.

### Què fa
- **Blocs ⇄ codi, en 4 llenguatges:** C, C++, **Python** i **JavaScript** comparteixen blocs, colors i eines. Els blocs es col·loquen lliurement i es **lliguen amb un fil de llana**; els niats es trenen amb el del bloc pare. Els errors es mostren com a **nusos**.
- **S'executa de debò:** **terminal interactiu**, correcció automàtica amb proves ocultes i **depurador pas a pas** (breakpoints, F5 / F10 / F11 / Maj+F11, variables i pila de crides).
- **MichiCode, el tutor:** explica el bloc o l'error, dona pistes progressives (mai la solució) i revisa el codi. Si un alumne demana la solució, apareix el MichiCode enfadat i es crea una incidència.
- **El profe dins del procés:** botó vermell **«En línia»**, **pantalla de l'alumne en directe** amb les línies noves en verd, **historial de versions tipus git** i un **assistent del professor** amb dades reals.
- **Motivació:** assoliments de Fàcil a Hacker, **MichiCoins** i botiga d'aspectes. Tutorial guiat **«Run a test»**.
- **12 classes i 72 desafiaments originals**, temes, tasques, simulacres, fòrum i projectes. Castellà, català i anglès.

### Com funciona
Motor propi de C / C++ i intèrpret dinàmic aïllat per a Python i JavaScript (només s'analitzen, mai s'executen amb els motors reals). El directe s'envia a `POST /api/live`, es desa a `live_sessions` i **Supabase Realtime** l'envia només al professor de l'aula (**Row Level Security**). Moderació de noms i textos, filtre de la IA, límits d'ús, CSP i consultes parametritzades. Comparació d'agents (Claude Agent, Codex i Junie) a JetBrains Air: [informe](docs/model-comparison.md).

### Comptes de demostració (contrasenya `Demo1234`)
Professores: `marta.vidal@knitpurrcode.com`, `nuria.soler@knitpurrcode.com` · Alumnes: `aina.costa@knitpurrcode.com`, `pol.roca@knitpurrcode.com` · Tècnic: `tecnico@knitpurrcode.com`.

### Futur
- 📱 **App mòbil i d'escriptori** sobre el mateix backend, amb pràctica sense connexió.
- 🧠 Tutoria amb IA amb memòria entre exercicis i patrons d'error de tota la classe.
- 🔌 Plugin per als IDE de JetBrains i més llenguatges (Java, Kotlin).
- 🏫 Posada en marxa en centres reals amb desafiaments creats pel professorat.

---

## 👥 Team
**Alba De Vicente Companys** & **John Jairo Gutierrez Posada** — Industrial Electronics and Automation Engineering students at Universitat Rovira i Virgili (URV).

All people, schools and classes in the demo are fictional.
