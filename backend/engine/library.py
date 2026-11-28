"""Standard library surface the engine supports: which header declares each name, arity and
whether it lives in namespace std (C++). Used by the checker; the interpreter implements them.
"""

from __future__ import annotations

STDIO = ("<stdio.h>", "<cstdio>")
STDLIB = ("<stdlib.h>", "<cstdlib>")
STRING_H = ("<string.h>", "<cstring>")
MATH = ("<math.h>", "<cmath>")
CTYPE = ("<ctype.h>", "<cctype>")
TIME = ("<time.h>", "<ctime>")


def _fn(headers, lo, hi=None, std=False, refs=(), cpp_only=False):
    return {
        "headers": headers,
        "min": lo,
        "max": lo if hi is None else hi,
        "std": std,
        "refs": refs,
        "cpp_only": cpp_only,
    }


# C functions (also valid in C++ through the <c...> headers or <iostream> for stdio)
FUNCTIONS: dict[str, dict] = {
    "printf": _fn(STDIO, 1, 99),
    "scanf": _fn(STDIO, 1, 99),
    "puts": _fn(STDIO, 1),
    "putchar": _fn(STDIO, 1),
    "getchar": _fn(STDIO, 0),
    "abs": _fn(STDLIB + MATH, 1),
    "labs": _fn(STDLIB, 1),
    "atoi": _fn(STDLIB, 1),
    "atof": _fn(STDLIB, 1),
    "rand": _fn(STDLIB, 0),
    "srand": _fn(STDLIB, 1),
    "exit": _fn(STDLIB, 1),
    "strlen": _fn(STRING_H, 1),
    "strcpy": _fn(STRING_H, 2),
    "strncpy": _fn(STRING_H, 3),
    "strcat": _fn(STRING_H, 2),
    "strcmp": _fn(STRING_H, 2),
    "strncmp": _fn(STRING_H, 3),
    "sqrt": _fn(MATH, 1),
    "pow": _fn(MATH, 2),
    "fabs": _fn(MATH, 1),
    "floor": _fn(MATH, 1),
    "ceil": _fn(MATH, 1),
    "round": _fn(MATH, 1),
    "trunc": _fn(MATH, 1),
    "sin": _fn(MATH, 1),
    "cos": _fn(MATH, 1),
    "tan": _fn(MATH, 1),
    "atan": _fn(MATH, 1),
    "atan2": _fn(MATH, 2),
    "log": _fn(MATH, 1),
    "log10": _fn(MATH, 1),
    "log2": _fn(MATH, 1),
    "exp": _fn(MATH, 1),
    "fmod": _fn(MATH, 2),
    "hypot": _fn(MATH, 2),
    "cbrt": _fn(MATH, 1),
    "toupper": _fn(CTYPE, 1),
    "tolower": _fn(CTYPE, 1),
    "isdigit": _fn(CTYPE, 1),
    "isalpha": _fn(CTYPE, 1),
    "isalnum": _fn(CTYPE, 1),
    "isspace": _fn(CTYPE, 1),
    "isupper": _fn(CTYPE, 1),
    "islower": _fn(CTYPE, 1),
    "ispunct": _fn(CTYPE, 1),
    "time": _fn(TIME, 1),
    # C++ (namespace std)
    "getline": _fn(("<string>", "<iostream>"), 2, std=True, refs=(1,), cpp_only=True),
    "to_string": _fn(("<string>", "<iostream>"), 1, std=True, cpp_only=True),
    "stoi": _fn(("<string>", "<iostream>"), 1, std=True, cpp_only=True),
    "stod": _fn(("<string>", "<iostream>"), 1, std=True, cpp_only=True),
    "sort": _fn(("<algorithm>",), 2, std=True, cpp_only=True),
    "reverse": _fn(("<algorithm>",), 2, std=True, cpp_only=True),
    "count": _fn(("<algorithm>",), 3, std=True, cpp_only=True),
    "max": _fn(("<algorithm>",), 2, std=True, cpp_only=True),
    "min": _fn(("<algorithm>",), 2, std=True, cpp_only=True),
    "swap": _fn(("<algorithm>", "<utility>", "<iostream>"), 2, std=True, refs=(0, 1), cpp_only=True),
    "accumulate": _fn(("<numeric>",), 3, std=True, cpp_only=True),
    "setprecision": _fn(("<iomanip>",), 1, std=True, cpp_only=True),
}

# Global names (constants and stream objects)
NAMES: dict[str, dict] = {
    "EOF": {"headers": STDIO, "std": False, "value": (-1, "int")},
    "NULL": {"headers": STDIO + STDLIB + STRING_H, "std": False, "value": (0, "long")},
    "RAND_MAX": {"headers": STDLIB, "std": False, "value": (2147483647, "int")},
    "INT_MAX": {"headers": ("<limits.h>", "<climits>"), "std": False, "value": (2147483647, "int")},
    "INT_MIN": {"headers": ("<limits.h>", "<climits>"), "std": False, "value": (-2147483648, "int")},
    "M_PI": {"headers": MATH, "std": False, "value": (3.141592653589793, "double")},
    "cout": {"headers": ("<iostream>",), "std": True, "cpp_only": True},
    "cin": {"headers": ("<iostream>",), "std": True, "cpp_only": True},
    "endl": {"headers": ("<iostream>",), "std": True, "cpp_only": True},
    "fixed": {"headers": ("<iostream>", "<iomanip>"), "std": True, "cpp_only": True},
}

# Type names that need a header / namespace
TYPES: dict[str, dict] = {
    "string": {"headers": ("<string>", "<iostream>"), "std": True, "cpp_only": True},
    "vector": {"headers": ("<vector>",), "std": True, "cpp_only": True},
    "bool": {"headers": ("<stdbool.h>",), "std": False, "c_header": True},
}

# Member functions available on std::string and std::vector
STRING_METHODS = {
    "length": (0, 0),
    "size": (0, 0),
    "empty": (0, 0),
    "substr": (1, 2),
    "push_back": (1, 1),
    "pop_back": (0, 0),
    "at": (1, 1),
    "find": (1, 1),
    "c_str": (0, 0),
    "back": (0, 0),
    "front": (0, 0),
    "append": (1, 1),
    "clear": (0, 0),
    "begin": (0, 0),
    "end": (0, 0),
}
VECTOR_METHODS = {
    "push_back": (1, 1),
    "pop_back": (0, 0),
    "size": (0, 0),
    "empty": (0, 0),
    "back": (0, 0),
    "front": (0, 0),
    "clear": (0, 0),
    "at": (1, 1),
    "begin": (0, 0),
    "end": (0, 0),
    "resize": (1, 2),
}

# printf conversions accepted for each kind of argument
INT_CONVERSIONS = set("diouxXc")
FLOAT_CONVERSIONS = set("fFeEgG")
