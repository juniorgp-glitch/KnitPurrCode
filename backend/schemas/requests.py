"""Request bodies. Every field has explicit limits: the backend validates, never trusts the client."""

from typing import Literal

from pydantic import BaseModel, Field

Slug = Field(min_length=1, max_length=80, pattern=r"^[a-z0-9:\-]+$")


class LoginRequest(BaseModel):
    email: str = Field(min_length=3, max_length=120)
    password: str = Field(min_length=1, max_length=200)


class RefreshRequest(BaseModel):
    refresh_token: str = Field(min_length=10, max_length=2000, alias="refreshToken")


class RegisterRequest(BaseModel):
    name: str = Field(min_length=3, max_length=80)
    email: str = Field(min_length=6, max_length=120)
    password: str = Field(min_length=8, max_length=200)
    role: Literal["student", "teacher"]
    center_id: str = Field(min_length=3, max_length=20, alias="centerId")
    center_code: str = Field(min_length=9, max_length=9, alias="centerCode")


class ProfilePatch(BaseModel):
    name: str | None = Field(default=None, max_length=80)
    bio: str | None = Field(default=None, max_length=300)
    display_badge: Literal["none", "hacker", "flawless", "alternate"] | None = Field(default=None, alias="displayBadge")
    prefs: dict[str, bool] | None = None


class RunRequest(BaseModel):
    exercise: str | None = Field(default=None, max_length=80, pattern=r"^[a-z0-9:\-]+$")
    lang: Literal["c", "cpp", "py", "js"] | None = None
    code: str = Field(max_length=20000)
    stdin: str = Field(default="", max_length=5000)
    interactive: bool = False


class SubmitRequest(BaseModel):
    code: str = Field(max_length=20000)


class LivePush(BaseModel):
    exercise: str = Slug
    course: str | None = Field(default=None, max_length=20)
    lang: Literal["c", "cpp", "py", "js"] | None = None
    code: str = Field(max_length=20000)
    selected: str = Field(default="", max_length=200)
    screen: dict | None = None  # mirror of the editor screen (validated / trimmed in the service)


class LiveLeave(BaseModel):
    exercise: str = Slug


class RunReport(BaseModel):
    exercise: str = Slug
    output: str = Field(default="", max_length=4000)
    ok: bool = True


class TutorRequest(BaseModel):
    exercise: str = Slug
    course: str | None = Field(default=None, max_length=20)
    lang: Literal["c", "cpp", "py", "js"] | None = None
    mode: Literal["explain", "hint", "review", "block", "error"]
    message: str = Field(default="", max_length=1000)
    locale: Literal["es", "ca", "en"] = "es"
    local_answer: str = Field(default="", max_length=3000, alias="localAnswer")
    code: str = Field(default="", max_length=20000)


class IncidentRequest(BaseModel):
    category: Literal["bug", "content", "account", "classroom", "abuse", "other"]
    description: str = Field(min_length=10, max_length=2000)
    page: str = Field(default="", max_length=300)


class IncidentPatch(BaseModel):
    status: Literal["open", "in_progress", "resolved", "dismissed"] | None = None
    admin_note: str | None = Field(default=None, max_length=2000, alias="adminNote")


class ReviewRequest(BaseModel):
    rating: int = Field(ge=1, le=5)
    text: str = Field(min_length=10, max_length=600)


class TeacherQuestion(BaseModel):
    question: str = Field(min_length=1, max_length=500)


class IntegrityCheck(BaseModel):
    course: str = Field(min_length=1, max_length=20)
    message: str = Field(min_length=1, max_length=1000)
    locale: Literal["es", "ca", "en"] = "es"


class BuyRequest(BaseModel):
    item: str = Field(min_length=2, max_length=40, pattern=r"^[a-z0-9_-]+$")


class EquipRequest(BaseModel):
    slot: Literal["name", "title", "frame"]
    item: str | None = Field(default=None, max_length=40, pattern=r"^[a-z0-9_-]+$")


class TutorialRun(BaseModel):
    code: str = Field(max_length=4000)
    stdin: str = Field(default="", max_length=500)


class ParseRequest(BaseModel):
    code: str = Field(max_length=20000)
    lang: Literal["py", "js"]
