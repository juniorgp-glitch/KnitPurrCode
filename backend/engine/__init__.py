"""KnitPurrCode language engine: parser, static checker ("compiler") and interpreter for a
teaching subset of C and C++. Pure Python, no compiler binaries, safe step/output limits.
"""

from backend.engine.evaluator import compile_code, evaluate, run_code

__all__ = ["compile_code", "evaluate", "run_code"]
