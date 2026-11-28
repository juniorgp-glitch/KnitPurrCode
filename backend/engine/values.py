"""Runtime values and C type rules (integer widths, conversions, string escapes)."""

from __future__ import annotations

import math
import struct

INT_WIDTH = {
    "char": (8, True),
    "signed char": (8, True),
    "unsigned char": (8, False),
    "short": (16, True),
    "unsigned short": (16, False),
    "int": (32, True),
    "unsigned int": (32, False),
    "long": (64, True),
    "unsigned long": (64, False),
    "long long": (64, True),
    "unsigned long long": (64, False),
    "size_t": (64, False),
    "bool": (1, False),
}
FLOAT_TYPES = ("float", "double", "long double")
RANK = {
    "bool": 0,
    "char": 1,
    "signed char": 1,
    "unsigned char": 1,
    "short": 2,
    "unsigned short": 2,
    "int": 3,
    "unsigned int": 3,
    "long": 4,
    "unsigned long": 4,
    "long long": 5,
    "unsigned long long": 5,
    "size_t": 5,
    "float": 6,
    "double": 7,
    "long double": 8,
}


class RuntimeFault(Exception):
    """Runtime error raised while executing the student's program."""

    def __init__(self, code: str, line: int = 0, **params):
        super().__init__(code)
        self.code = code
        self.line = line
        self.params = params

    def to_dict(self) -> dict:
        return {"code": self.code, "line": self.line, "params": self.params}


def base_type(t: str) -> str:
    return t[5:] if t.startswith("std::") else t


def is_vector(t: str) -> bool:
    return base_type(t).startswith("vector<")


def vector_elem(t: str) -> str:
    b = base_type(t)
    return b[len("vector<") : -1]


def is_string(t: str) -> bool:
    return base_type(t) == "string"


def is_int(t: str) -> bool:
    return t in INT_WIDTH


def is_float(t: str) -> bool:
    return t in FLOAT_TYPES


def is_numeric(t: str) -> bool:
    return is_int(t) or is_float(t)


def wrap_int(value: int, t: str) -> int:
    if t == "bool":
        return 1 if value else 0
    bits, signed = INT_WIDTH.get(t, (32, True))
    value &= (1 << bits) - 1
    if signed and value >= 1 << (bits - 1):
        value -= 1 << bits
    return value


def to_float32(x: float) -> float:
    try:
        return struct.unpack("f", struct.pack("f", x))[0]
    except (OverflowError, struct.error):
        return math.copysign(math.inf, x)


def convert(value, to_t: str, line: int = 0):
    """Implicit conversion (assignment, parameter passing, return)."""
    t = base_type(to_t)
    if value is None:
        return None
    if is_int(t):
        if isinstance(value, float):
            if math.isnan(value) or math.isinf(value):
                return 0
            value = int(value)  # truncates toward zero, like C
        if isinstance(value, CppStr):
            raise RuntimeFault("type_mismatch", line, expected=to_t, got="string")
        return wrap_int(int(value), t)
    if is_float(t):
        if isinstance(value, CppStr):
            raise RuntimeFault("type_mismatch", line, expected=to_t, got="string")
        value = float(value)
        return to_float32(value) if t == "float" else value
    if t == "string":
        if isinstance(value, CppStr):
            return CppStr(value.s)
        if isinstance(value, CArray):
            return CppStr(value.cstring())
        if isinstance(value, str):
            return CppStr(value)
        if isinstance(value, int):
            return CppStr(chr(value & 0xFF))
        raise RuntimeFault("type_mismatch", line, expected=to_t, got="number")
    if is_vector(t):
        if isinstance(value, Vector):
            return Vector(value.elem, list(value.items))
        return value
    return value


class CppStr:
    __slots__ = ("s",)

    def __init__(self, s: str = ""):
        self.s = s

    def __repr__(self) -> str:
        return f"CppStr({self.s!r})"


class CArray:
    """Fixed-size C array (char arrays are C strings terminated by 0)."""

    __slots__ = ("elem", "items")

    def __init__(self, elem: str, items: list):
        self.elem = elem
        self.items = items

    def cstring(self) -> str:
        out = []
        for c in self.items:
            if c is None or c == 0:
                break
            out.append(chr(c & 0xFF))
        return "".join(out)

    def set_cstring(self, text: str, line: int = 0) -> None:
        if len(text) + 1 > len(self.items):
            raise RuntimeFault("buffer_overflow", line, size=len(self.items), needed=len(text) + 1)
        for i, ch in enumerate(text):
            self.items[i] = ord(ch) & 0xFF if ord(ch) < 256 else ord("?")
        self.items[len(text)] = 0


class Vector:
    __slots__ = ("elem", "items")

    def __init__(self, elem: str, items: list | None = None):
        self.elem = elem
        self.items = items if items is not None else []


class Iter:
    __slots__ = ("container", "pos")

    def __init__(self, container, pos: int):
        self.container = container
        self.pos = pos


class Var:
    __slots__ = ("vtype", "value", "const", "name")

    def __init__(self, vtype: str, value, const: bool = False, name: str = ""):
        self.vtype = vtype
        self.value = value
        self.const = const
        self.name = name


class LValue:
    """Something you can assign to: a variable, an array/vector element or a string character."""

    def __init__(self, getter, setter, vtype: str, name: str = "", const: bool = False):
        self.get = getter
        self.set = setter
        self.vtype = vtype
        self.name = name
        self.const = const


ESCAPES = {
    "n": "\n",
    "t": "\t",
    "\\": "\\",
    '"': '"',
    "'": "'",
    "0": "\0",
    "r": "\r",
    "a": "\a",
    "b": "\b",
    "f": "\f",
    "v": "\v",
    "?": "?",
}


def unescape(text: str) -> str:
    out = []
    i = 0
    while i < len(text):
        ch = text[i]
        if ch == "\\" and i + 1 < len(text):
            nxt = text[i + 1]
            if nxt == "x":
                j = i + 2
                while j < len(text) and text[j] in "0123456789abcdefABCDEF":
                    j += 1
                out.append(chr(int(text[i + 2 : j] or "0", 16) & 0xFF))
                i = j
                continue
            if nxt in "01234567":
                j = i + 1
                while j < len(text) and j < i + 4 and text[j] in "01234567":
                    j += 1
                out.append(chr(int(text[i + 1 : j], 8) & 0xFF))
                i = j
                continue
            out.append(ESCAPES.get(nxt, nxt))
            i += 2
            continue
        out.append(ch)
        i += 1
    return "".join(out)


def parse_number(text: str) -> tuple[int | float, str]:
    raw = text.lower()
    suffix_free = raw.rstrip("ulf") if not raw.startswith("0x") else raw.rstrip("ul")
    is_floaty = not raw.startswith("0x") and ("." in raw or "e" in raw or raw.endswith("f"))
    if is_floaty:
        value = float(suffix_free)
        if raw.endswith("f"):
            return to_float32(value), "float"
        return value, "double"
    value = (
        int(suffix_free, 16)
        if raw.startswith("0x")
        else int(suffix_free, 8 if len(suffix_free) > 1 and suffix_free.startswith("0") else 10)
    )
    tail = raw[len(suffix_free) :]
    if "ll" in tail:
        return value, "unsigned long long" if "u" in tail else "long long"
    if "l" in tail:
        return value, "unsigned long" if "u" in tail else "long"
    if "u" in tail:
        return value, "unsigned int"
    return value, "int" if value <= 2147483647 else "long"
