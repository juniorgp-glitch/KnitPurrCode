"""Console I/O semantics: printf formatting, scanf / cin input parsing, cout number formatting."""

from __future__ import annotations

import math
import re

from backend.engine.values import CArray, CppStr, RuntimeFault, is_float, is_int, wrap_int

SPEC = re.compile(r"%([-+ #0]*)(\d+|\*)?(?:\.(\d+|\*))?(hh|h|ll|l|L|z|j|t)?([diouxXfFeEgGcsp%])")


def format_specs(fmt: str) -> list[tuple[str, str]]:
    """List of (conversion, length) for each argument-consuming spec in a format string."""
    out = []
    for m in SPEC.finditer(fmt):
        conv = m.group(5)
        if conv == "%":
            continue
        if m.group(2) == "*":
            out.append(("*", ""))
        if m.group(3) == "*":
            out.append(("*", ""))
        out.append((conv, m.group(4) or ""))
    return out


def scanf_specs(fmt: str) -> list[str]:
    out = []
    for m in re.finditer(r"%(\*)?(\d+)?(hh|h|ll|l|L)?(\[[^\]]*\]|[diouxXfFeEgGcs%])", fmt):
        if m.group(4) == "%" or m.group(1):
            continue
        out.append(m.group(4) + ("l" if m.group(3) in ("l", "ll", "L") else ""))
    return out


def _c_float(value: float, spec: str) -> str:
    if math.isnan(value):
        return "-nan" if math.copysign(1, value) < 0 else "nan"
    return spec % value


def c_printf(fmt: str, args: list, line: int = 0) -> str:
    """args: list of (value, type) already evaluated."""
    out = []
    pos = 0
    arg_i = 0

    def take():
        nonlocal arg_i
        if arg_i >= len(args):
            raise RuntimeFault("printf_missing_arg", line)
        a = args[arg_i]
        arg_i += 1
        return a

    for m in SPEC.finditer(fmt):
        out.append(fmt[pos : m.start()])
        pos = m.end()
        flags, width, prec, length, conv = m.groups()
        if conv == "%":
            out.append("%")
            continue
        if width == "*":
            width = str(int(take()[0]))
        if prec == "*":
            prec = str(int(take()[0]))
        spec = "%" + flags + (width or "") + ("." + prec if prec is not None else "")
        value, vtype = take()
        if conv in "di":
            if isinstance(value, float):
                value = int(value)
            out.append((spec + "d") % int(value))
        elif conv in "ouxX":
            v = int(value) if not isinstance(value, float) else int(value)
            bits = 64 if length in ("l", "ll", "z", "j") else 32
            v &= (1 << bits) - 1
            out.append((spec + ("d" if conv == "u" else conv)) % v)
        elif conv in "fFeEgG":
            out.append(_c_float(float(value) if not isinstance(value, CppStr) else 0.0, spec + conv))
        elif conv == "c":
            out.append((spec + "s") % chr(int(value) & 0xFF))
        elif conv == "s":
            if isinstance(value, CArray):
                text = value.cstring()
            elif isinstance(value, CppStr):
                text = value.s
            elif isinstance(value, str):
                text = value
            else:
                raise RuntimeFault("printf_bad_string", line)
            out.append((spec + "s") % text)
        elif conv == "p":
            out.append("0x7ffd0000")
    out.append(fmt[pos:])
    return "".join(out)


def cout_number(value, vtype: str, precision: int, fixed: bool) -> str:
    if vtype == "char" or vtype == "signed char" or vtype == "unsigned char":
        return chr(int(value) & 0xFF)
    if vtype == "bool":
        return "1" if value else "0"
    if is_float(vtype) or isinstance(value, float):
        v = float(value)
        if math.isinf(v):
            return "inf" if v > 0 else "-inf"
        if math.isnan(v):
            return "nan"
        if fixed:
            return f"{v:.{precision}f}"
        text = f"{v:.{max(precision, 1)}g}"
        return text
    if is_int(vtype) or isinstance(value, int):
        return str(int(value))
    return str(value)


class InputNeeded(Exception):
    """The program wants more keyboard input than the student has typed (interactive terminal)."""


class InputStream:
    """stdin shared by scanf, getchar, cin and getline (same position, like a real terminal)."""

    def __init__(self, text: str, interactive: bool = False):
        self.text = text or ""
        self.pos = 0
        self.failed = False
        self.interactive = interactive

    def at_eof(self) -> bool:
        if self.pos >= len(self.text) and self.interactive:
            # Interactive terminal: stop here and ask the student to type the next value
            raise InputNeeded()
        return self.pos >= len(self.text)

    def skip_ws(self) -> None:
        while self.pos < len(self.text) and self.text[self.pos] in " \t\n\r\f\v":
            self.pos += 1

    def read_char(self) -> int:
        if self.at_eof():
            return -1
        ch = self.text[self.pos]
        self.pos += 1
        return ord(ch)

    def read_word(self) -> str | None:
        self.skip_ws()
        if self.at_eof():
            return None
        start = self.pos
        while self.pos < len(self.text) and self.text[self.pos] not in " \t\n\r\f\v":
            self.pos += 1
        return self.text[start : self.pos]

    def read_int(self) -> int | None:
        self.skip_ws()
        m = re.compile(r"[+-]?\d+").match(self.text, self.pos)
        if not m:
            return None
        self.pos = m.end()
        return int(m.group(0))

    def read_float(self) -> float | None:
        self.skip_ws()
        m = re.compile(r"[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?").match(self.text, self.pos)
        if not m:
            return None
        self.pos = m.end()
        return float(m.group(0))

    def read_line(self) -> str | None:
        if self.at_eof():
            return None
        end = self.text.find("\n", self.pos)
        if end == -1:
            end = len(self.text)
        line = self.text[self.pos : end]
        self.pos = min(end + 1, len(self.text))
        return line.rstrip("\r")

    def read_scanset(self, spec: str) -> str | None:
        negate = spec.startswith("[^")
        chars = spec[2:-1] if negate else spec[1:-1]
        chars = chars.replace("\\n", "\n").replace("\\t", "\t")
        start = self.pos
        while self.pos < len(self.text) and ((self.text[self.pos] in chars) != negate):
            self.pos += 1
        return self.text[start : self.pos] if self.pos > start else None


def c_scanf(stream: InputStream, fmt: str, targets: list, line: int = 0) -> int:
    """targets: list of LValue or CArray. Returns the number of assigned items (or -1 on EOF)."""
    assigned = 0
    t_i = 0
    i = 0
    while i < len(fmt):
        ch = fmt[i]
        if ch in " \t\n":
            stream.skip_ws()
            i += 1
            continue
        if ch != "%":
            if stream.at_eof():
                return assigned if assigned else -1
            if stream.text[stream.pos] != ch:
                return assigned
            stream.pos += 1
            i += 1
            continue
        m = re.compile(r"%(\*)?(\d+)?(hh|h|ll|l|L)?(\[[^\]]*\]|[diouxXfFeEgGcs%])").match(fmt, i)
        if not m:
            i += 1
            continue
        i = m.end()
        skip, width, _length, conv = m.groups()
        if conv == "%":
            stream.skip_ws()
            if not stream.at_eof() and stream.text[stream.pos] == "%":
                stream.pos += 1
            continue
        if conv not in ("c",) and not conv.startswith("["):
            stream.skip_ws()
        if stream.at_eof():
            return assigned if assigned else -1
        if conv in "diuoxX":
            value = stream.read_int()
        elif conv in "fFeEgG":
            value = stream.read_float()
        elif conv == "c":
            value = stream.read_char()
        elif conv == "s":
            value = stream.read_word()
            if value is not None and width:
                extra = value[int(width) :]
                value = value[: int(width)]
                stream.pos -= len(extra)
        else:
            value = stream.read_scanset(conv)
        if value is None:
            return assigned
        if skip:
            continue
        if t_i >= len(targets):
            raise RuntimeFault("scanf_missing_arg", line)
        target = targets[t_i]
        t_i += 1
        if isinstance(target, CArray):
            target.set_cstring(str(value), line)
        elif isinstance(value, str):
            if hasattr(target, "vtype") and target.vtype in ("string", "std::string"):
                target.set(CppStr(value))
            else:
                raise RuntimeFault("scanf_needs_array", line)
        else:
            vtype = target.vtype
            if is_int(vtype):
                target.set(wrap_int(int(value), vtype))
            elif is_float(vtype):
                target.set(float(value))
            else:
                raise RuntimeFault("scanf_bad_target", line)
        assigned += 1
    return assigned
