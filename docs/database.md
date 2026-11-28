# Database

Supabase (PostgreSQL). The schema lives in versioned migrations under
[`supabase/migrations/`](../supabase/migrations), demo data in
[`supabase/seed.sql`](../supabase/seed.sql).

## Data model

```mermaid
erDiagram
    organizations ||--o{ profiles : "has"
    organizations ||--o{ classrooms : "has"
    organizations ||--o{ exercises : "private library"
    profiles ||--o{ classrooms : "teaches"
    classrooms ||--o{ classroom_members : "has"
    profiles ||--o{ classroom_members : "joins"
    classrooms ||--o{ assignments : "gets"
    exercises ||--o{ assignments : "assigned as"
    exercises ||--o| exercise_solutions : "has (staff only)"
    assignments ||--o{ attempts : "worked on in"
    profiles ||--o{ attempts : "makes"
    attempts ||--o{ attempt_events : "logs"

    organizations { uuid id PK
        text name
        enum type "school | institute | academy"
        text city
        text code "unique, e.g. TEIX-2041" }
    profiles { uuid id PK "= auth.users.id"
        uuid organization_id FK
        text full_name
        enum role "student | teacher | admin" }
    classrooms { uuid id PK
        uuid organization_id FK
        uuid teacher_id FK
        text name
        text join_code "students type it to join" }
    exercises { uuid id PK
        uuid organization_id FK "null = shared library"
        text title
        text concept "loops, conditionals..."
        jsonb starter_blocks "buggy program to read or fix" }
    exercise_solutions { uuid exercise_id PK
        jsonb solution_blocks }
    assignments { uuid id PK
        uuid classroom_id FK
        uuid exercise_id FK }
    attempts { uuid id PK
        uuid assignment_id FK
        uuid student_id FK
        jsonb blocks "live workspace"
        enum status "in_progress | stuck | completed" }
    attempt_events { bigint id PK
        uuid attempt_id FK
        enum type "run | error | hint_requested | hint_given | completed"
        jsonb payload }
```

| Table | What it stores |
|---|---|
| `organizations` | Schools, institutes and academies (top-level tenant), each with a unique `code` users type on sign-up |
| `profiles` | Every user, with role. Created automatically on sign-up |
| `classrooms` | A teacher's group. Students join with a 6-character `join_code` |
| `exercises` | Block exercises. `organization_id = null` means the shared library |
| `exercise_solutions` | Reference solutions, readable by teachers only |
| `assignments` | Which exercises each classroom has to do |
| `attempts` | Each student's live block workspace (streamed to the teacher) |
| `attempt_events` | Runs, errors and hints: the data behind class-wide insights |

## Learning platform tables

Added by `20261129100000_learning_platform.sql`:

| Table | What it stores | Who can read it (RLS) |
|---|---|---|
| `exercise_results` | Per student and exercise: attempts, passed, first try, best score | The student, and teachers of their classrooms |
| `submissions` | Every Submit as a numbered version: code, diagnostics, test and requirement results, score | The student, and the classroom teacher |
| `live_sessions` | The code a student is editing now, its diagnostics, status and last output (Realtime) | The student, and the classroom teacher |
| `tutor_messages` | The MichiCode conversation of each live session (Realtime) | Whoever can see the session |
| `achievements` | Unlocked recognitions: `hacker`, `flawless` | The student, and their teachers |
| `incidents` | Reports from students/teachers: category, description, page, status, admin note | The reporter, and admins |
| `reviews` | Five-star reviews (one per account); seeded demo rows have `is_demo = true` | Everyone |
| `usage_counters` | Fixed-window counters for rate limits (`bump_usage`) | Nobody (backend only) |

`profiles` gained `slug`, `email`, `bio`, `display_badge` (which recognition colours the name) and `prefs`;
`classrooms` gained `slug` and `language` (`c` / `cpp`). Writes to all these tables go through the backend
after validation; authenticated users have read policies only.

## Security (Row Level Security)

RLS is enabled on every table. In short:

- A **student** sees only their own profile, their classrooms, their assignments and their own attempts. They **cannot** read solutions.
- A **teacher** sees their organization's people, their own classrooms and every attempt in them, live.
- **Role and organization** cannot be changed by users (column-level grant: only `full_name` is editable). New users always start as `student`. Promotion to `teacher` happens in the backend with the secret key.
- Students join classrooms only through `join_classroom(code)`.
- The backend's secret key bypasses RLS, so it must never reach the browser.

## Realtime

`attempts` and `attempt_events` are published to Supabase Realtime. The teacher
dashboard subscribes to them, and RLS still applies to what each subscriber receives.

## Working with migrations

```bash
npx supabase link --project-ref <project-ref>     # once
npx supabase migration new <name>                 # create a new migration file
npx supabase db push                              # apply pending migrations
npx supabase db push --include-seed               # ...and load demo data
```

Never edit a migration that has already been applied. Create a new one instead.
