"""Create the demo accounts and classrooms in Supabase (idempotent). Reviews are only real ones.

    uv run python scripts/seed_demo.py

Uses SUPABASE_URL / SUPABASE_SECRET_KEY from .env. Demo students and teachers share the public
demo password (fictional people only). The admin password is NOT public: it is read from
DEMO_ADMIN_PASSWORD or generated once and appended to .env (git-ignored).
"""

from __future__ import annotations

import secrets
import string
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from backend.core.config import get_settings  # noqa: E402
from backend.repositories.supabase_client import get_supabase  # noqa: E402

DEMO_PASSWORD = "Demo1234"
ORG = {"c-teix": "TEIX-2041", "c-cabd": "CABD-5520", "c-fila": "FILA-3187"}

# Same people as frontend/js/api/mock/demo-data.js
USERS = [
    ("t-marta", "Marta Vidal Puig", "marta.vidal", "teacher", "c-teix"),
    ("t-jordi", "Jordi Serra Camps", "jordi.serra", "teacher", "c-teix"),
    ("t-laura", "Laura Ferrer Soler", "laura.ferrer", "teacher", "c-cabd"),
    ("t-pau", "Pau Roca Martí", "pau.roca", "teacher", "c-fila"),
    ("s-aina", "Aina Costa Ribas", "aina.costa", "student", "c-teix"),
    ("s-nil", "Nil Puig Bosch", "nil.puig", "student", "c-teix"),
    ("s-julia", "Júlia Font Mas", "julia.font", "student", "c-teix"),
    ("s-eric", "Èric Mas Vilalta", "eric.mas", "student", "c-teix"),
    ("s-clara", "Clara Bosch Pons", "clara.bosch", "student", "c-teix"),
    ("s-marc", "Marc Riera Soler", "marc.riera", "student", "c-teix"),
    ("s-laia", "Laia Camps Roig", "laia.camps", "student", "c-teix"),
    ("s-hugo", "Hugo Martín Gil", "hugo.martin", "student", "c-cabd"),
    ("s-lucia", "Lucía Romero Vega", "lucia.romero", "student", "c-cabd"),
    ("t-nuria", "Núria Soler Vidal", "nuria.soler", "teacher", "c-teix"),
    ("s-pol", "Pol Roca Font", "pol.roca", "student", "c-teix"),
    ("s-oriol", "Oriol Pons Ferré", "oriol.pons", "student", "c-fila"),
]

COURSES = [
    (
        "k-pc1",
        "Fundamentos de C",
        "t-marta",
        "c-teix",
        "c",
        ["s-aina", "s-nil", "s-julia", "s-eric", "s-clara", "s-marc", "s-laia"],
    ),
    ("k-log2", "Decisiones y bucles en C", "t-jordi", "c-teix", "c", ["s-aina", "s-nil", "s-julia", "s-clara"]),
    ("k-rob", "C++ para robótica", "t-marta", "c-teix", "cpp", ["s-aina", "s-eric", "s-marc", "s-laia"]),
    ("k-art", "Arte ASCII con bucles", "t-jordi", "c-teix", "c", ["s-aina", "s-julia", "s-nil", "s-laia"]),
    ("k-ini", "Iniciación a C++", "t-laura", "c-cabd", "cpp", ["s-hugo", "s-lucia"]),
    ("k-mak", "Depuración en C", "t-pau", "c-fila", "c", ["s-oriol"]),
    ("k-pc2", "Programación en C · 4º ESO B", "t-nuria", "c-teix", "c", ["s-pol", "s-julia", "s-marc", "s-clara"]),
    ("k-txt", "Texto y cadenas en C", "t-nuria", "c-teix", "c", ["s-pol", "s-aina", "s-julia", "s-marc", "s-clara"]),
    (
        "k-arr",
        "Arrays y estadística en C",
        "t-marta",
        "c-teix",
        "c",
        ["s-nil", "s-eric", "s-pol", "s-clara", "s-julia"],
    ),
    (
        "k-fun",
        "Funciones y recursividad en C++",
        "t-jordi",
        "c-teix",
        "cpp",
        ["s-aina", "s-nil", "s-eric", "s-marc", "s-pol"],
    ),
    ("k-py", "Python desde cero", "t-nuria", "c-teix", "py", ["s-pol", "s-aina", "s-nil", "s-julia", "s-clara"]),
    ("k-js", "JavaScript desde cero", "t-jordi", "c-teix", "js", ["s-eric", "s-marc", "s-nil", "s-clara", "s-pol"]),
]


def find_user_id(admin, email: str) -> str | None:
    page = 1
    while True:
        users = admin.list_users(page=page, per_page=200)
        for u in users:
            if (u.email or "").lower() == email:
                return u.id
        if len(users) < 200:
            return None
        page += 1


def ensure_user(admin, email: str, password: str, name: str) -> str:
    existing = find_user_id(admin, email)
    if existing:
        admin.update_user_by_id(existing, {"password": password, "user_metadata": {"full_name": name}})
        return existing
    created = admin.create_user(
        {"email": email, "password": password, "email_confirm": True, "user_metadata": {"full_name": name}}
    )
    return created.user.id


def admin_password() -> str:
    env_path = Path(__file__).resolve().parents[1] / ".env"
    text = env_path.read_text(encoding="utf-8") if env_path.exists() else ""
    for line in text.splitlines():
        if line.startswith("DEMO_ADMIN_PASSWORD=") and line.split("=", 1)[1].strip():
            return line.split("=", 1)[1].strip()
    alphabet = string.ascii_letters + string.digits
    password = "Kpc-" + "".join(secrets.choice(alphabet) for _ in range(18)) + "7"
    with env_path.open("a", encoding="utf-8") as fh:
        fh.write(
            "\n# Admin panel account (admin@knitpurrcode.com). Local only, never commit.\n"
            f"DEMO_ADMIN_PASSWORD={password}\n"
        )
    print("Generated a new admin password and saved it to .env (DEMO_ADMIN_PASSWORD).")
    return password


def main() -> None:
    if not get_settings().supabase_enabled:
        sys.exit("Supabase is not configured (.env)")
    db = get_supabase()
    admin = db.auth.admin
    orgs = {o["code"]: o["id"] for o in db.table("organizations").select("id, code").execute().data}

    ids: dict[str, str] = {}
    for slug, name, email, role, center in USERS:
        uid = ensure_user(admin, f"{email}@knitpurrcode.com", DEMO_PASSWORD, name)
        db.table("profiles").update(
            {
                "slug": slug,
                "full_name": name,
                "email": f"{email}@knitpurrcode.com",
                "role": role,
                "organization_id": orgs[ORG[center]],
            }
        ).eq("id", uid).execute()
        ids[slug] = uid
        print("user", slug)

    uid = ensure_user(admin, "admin@knitpurrcode.com", admin_password(), "Equipo KnitPurrCode")
    db.table("profiles").update(
        {"slug": "a-admin", "full_name": "Equipo KnitPurrCode", "email": "admin@knitpurrcode.com", "role": "admin"}
    ).eq("id", uid).execute()
    print("user a-admin")

    # Public demo technician (admin role) so the jury can open the incidents panel
    uid = ensure_user(admin, "tecnico@knitpurrcode.com", DEMO_PASSWORD, "Técnico de soporte (demo)")
    db.table("profiles").update(
        {
            "slug": "a-tecnico",
            "full_name": "Técnico de soporte (demo)",
            "email": "tecnico@knitpurrcode.com",
            "role": "admin",
        }
    ).eq("id", uid).execute()
    print("user a-tecnico")

    for slug, name, teacher, center, lang, students in COURSES:
        row = {
            "slug": slug,
            "name": name,
            "teacher_id": ids[teacher],
            "organization_id": orgs[ORG[center]],
            "language": lang,
        }
        existing = db.table("classrooms").select("id").eq("slug", slug).execute().data
        if existing:
            classroom_id = existing[0]["id"]
            db.table("classrooms").update(row).eq("id", classroom_id).execute()
        else:
            classroom_id = db.table("classrooms").insert(row).execute().data[0]["id"]
        db.table("classroom_members").delete().eq("classroom_id", classroom_id).execute()
        db.table("classroom_members").insert(
            [{"classroom_id": classroom_id, "student_id": ids[s]} for s in students]
        ).execute()
        print("classroom", slug, len(students))

    assign_school_teachers(db)
    print("done")


def assign_school_teachers(db) -> None:
    """Every class: its main teacher plus every teacher of its school (the DB triggers keep this
    up to date; done here too so a re-seed always leaves it complete). Fails if a class has none."""
    teachers = db.table("profiles").select("id, organization_id").eq("role", "teacher").execute().data
    rows = []
    for c in db.table("classrooms").select("id, slug, teacher_id, organization_id").execute().data:
        assigned = {c["teacher_id"]} | {t["id"] for t in teachers if t["organization_id"] == c["organization_id"]}
        rows += [{"classroom_id": c["id"], "teacher_id": t} for t in assigned]
        print("teachers", c["slug"], len(assigned))
    if rows:
        db.table("classroom_teachers").upsert(rows, on_conflict="classroom_id,teacher_id").execute()
    covered = {r["classroom_id"] for r in db.table("classroom_teachers").select("classroom_id").execute().data}
    missing = [c["slug"] for c in db.table("classrooms").select("id, slug").execute().data if c["id"] not in covered]
    if missing:
        sys.exit(f"classes without a teacher: {missing}")


if __name__ == "__main__":
    main()
