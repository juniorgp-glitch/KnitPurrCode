# Block editor and language engine

The solution editor turns C / C++ into blocks and back without losing information, and grades
programs by compiling and running them on the server. This document explains the design.

## Blocks (from the design sheet `foto_estilo_code_bloques`)

| Category | Colour | Blocks |
|---|---|---|
| Datos | `#6BCCF0` | variable `[tipo ▾] (nombre) = ○`, constant `const`, `#define`, array `[tipo ▾] (nombre)[○] = {○ ⊕}`, `vector`, assignment, `++ / --`, variable and `v[○]` reporters |
| Condicionales | `#C586C0` | `if (○)` with ⊕ to add `else if` / `else` (same C-shaped structure) |
| Bucles | `#FEC3E0` | `while`, `for ( init ; ○ ; paso )`, `do while`, `for (x : v)`, `break`, `continue` |
| Funciones | `#D5C270` | function `[tipo ▾] (nombre)( parámetros ⊕ )`, `return ○`, call `(función)(○ ⊕)`, methods |
| Operadores | `#B9FF90` | `○ + ○`, `−`, `×`, `/`, `%`, `>`, `<`, `>=`, `<=`, `==`, `!=`, `&&`, `||`, `!○`, casts, `? :` |
| Librerías | `#1E7830` | `#include ✎`, `using namespace std;` |
| Consola | `#B65D3A` | `printf("✎" ⊕)`, `scanf("✎", &○ ⊕)`, `cout << ○ ⊕`, `cin >> ○ ⊕`, `getline`, `endl` |

Visual vocabulary:

- **○ hollow circles** are value slots: type a number or a variable, or drop an operator / call block.
  Typing an expression (`n % 2 == 0`) builds the nested blocks for you.
- **[tipo ▾]** data types are dropdowns (C: `int float double char long…`; C++ adds `string bool auto vector<…>`).
- **⊕** adds optional parts: `else if`, `else`, parameters, arguments, outputs, scanf variables.
- **✎ dashed boxes** are manual-writing gaps (headers, `printf` / `scanf` formats, comments, free statements).
  They look like paper, not like blocks, and are kept verbatim and evaluated.
- `&` in scanf is a toggle: forgetting it is a classic error the compiler explains.

Text on the light categories is dark ink and on the two dark categories (Librerías, Consola) white,
so every block keeps AA contrast in the light and dark themes. The category colours never change.

## Two-way sync

```
code ──parse (JS)──▶ AST ◀── block edits
 ▲                    │
 └──── generate ◀─────┘
```

- The AST *is* the block document (`frontend/js/editor/blocks/model.js`); every node has an id.
- Editing blocks regenerates the code (`lang/codegen.js`, deterministic formatting, minimal parentheses).
- Editing code re-parses it after a short pause (`lang/parser.js`). If it parses, the blocks are rebuilt;
  if not, the syntax error is marked on its line and the blocks keep the last valid version. While the code
  is the source of truth, the text you typed is kept exactly (formatting included).
- Empty slots are written as `__` in code, so a half-built program survives a round trip.
- The JS and Python parsers must produce identical trees: `tests/backend/test_parser_parity.py` checks it.

## Engine (server)

`backend/engine/` is a teaching implementation of C and C++ in pure Python:

| Module | Role |
|---|---|
| `lexer.py`, `parser.py` | Same grammar as the browser parser. The server always re-parses the code text; it never trusts a tree from the client |
| `checker.py` | "Compilation": undeclared names, missing `#include`, `std::`, types, `printf` / `scanf` formats (`%lf` for double, `&`), `const`, `%` on decimals, integer division, `=` in conditions, missing `return`… |
| `interpreter.py` | Executes the program with C semantics (32-bit `int`, truncating `/` and `%`, `float` precision, char arithmetic, arrays, references, recursion) |
| `cio.py`, `library.py` | `stdio.h`, `stdlib.h`, `string.h`, `math.h`, `ctype.h`, `iostream`, `string`, `vector`, `algorithm`, `iomanip`, `numeric` |
| `evaluator.py` | Grading: compiles, runs every test with its own stdin and compares the output, then checks requirements (e.g. "uses a loop", "defines `es_primo(n)`") so hard-coded answers fail |

Safety limits: 300 000 steps per run (infinite loops stop with `step_limit` and MichiCode shows up
tangled in yarn), 20 000 output characters, recursion depth, array size and code size limits.

Not supported (reported as a clear error, never silently ignored): pointers, `struct`, `switch`,
2D arrays, several variables in a `for` header.

## Exercises

`backend/content/` holds six challenges per course, one per level: Fácil, Normal, Difícil, Extremo,
Experto and Hacker. Each one has localized statement, objectives, a starter program, a server-only
reference solution, test inputs (some hidden), requirements and three progressive hints. Expected
outputs are computed by running the reference solution, and `tests/backend/test_content.py` checks
that every solution passes, every starter fails, and the public view exposes no secrets.

## MichiCode

- Contextual help (toggle saved in the profile): explains the selected block and the current error.
- Actions: explain this block, explain the error, give me a hint (1 → 3, from the server), review my code.
- Explanations come from the editor knowledge base (`explain.*`, `diag.*`, `runtime.*` in three languages).
  With an OpenAI key configured, free questions get an AI answer with strict rules, and a guard rejects
  answers that contain the solution.
- Every exchange is stored on the live session (teacher can read it) and rate-limited per hour and day.
