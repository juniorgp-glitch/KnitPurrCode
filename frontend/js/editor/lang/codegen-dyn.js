/**
 * Blocks (the shared AST) -> Python or JavaScript source code. Same contract as codegen.js:
 * returns { code, lineMap } with nodeId -> line so errors land on the right block.
 * Python: 4-space indentation, `pass` in empty bodies, and/or/not, True/False/None.
 * JavaScript: 2-space indentation, braces, semicolons, ===, let / const.
 */

const PREC = {
  "||": 3, "&&": 4, "==": 8, "!=": 8, "<": 9, ">": 9, "<=": 9, ">=": 9,
  "+": 11, "-": 11, "*": 12, "/": 12, "//": 12, "%": 12, "**": 14,
};

function prec(node) {
  if (!node) return 20;
  if (node.type === "bin") return PREC[node.op] ?? 1;
  if (node.type === "ternary") return 2;
  if (node.type === "un") return 13;
  if (node.type === "num" && String(node.value).startsWith("-")) return 13;
  return 20;
}

export function generateDynamic(program, lang) {
  const py = lang === "py";
  const unit = py ? "    " : "  ";
  const lines = [];
  const lineMap = {};
  const wrap = (s, need) => (need ? `(${s})` : s);

  function e(n) {
    if (!n || n.type === "slot") return "__";
    switch (n.type) {
      case "num": return n.value || "__";
      case "str": return `"${n.value}"`;
      case "char": return `"${n.value}"`;
      case "bool": return py ? (n.value ? "True" : "False") : n.value ? "true" : "false";
      case "var": return n.name || "__";
      case "list": return `[${n.items.map(e).join(", ")}]`;
      case "bin": {
        const p = PREC[n.op] ?? 1;
        let op = n.op;
        if (py && op === "&&") op = "and";
        else if (py && op === "||") op = "or";
        else if (!py && op === "==") op = "===";
        else if (!py && op === "!=") op = "!==";
        const right = p === 14 ? prec(n.right) < p : prec(n.right) <= p;
        return `${wrap(e(n.left), prec(n.left) < p)} ${op} ${wrap(e(n.right), right)}`;
      }
      case "un": {
        if (n.op === "!") return py ? `not ${wrap(e(n.expr), prec(n.expr) < 13)}` : `!${wrap(e(n.expr), prec(n.expr) < 13)}`;
        return `${n.op}${wrap(e(n.expr), prec(n.expr) < 13)}`;
      }
      case "ternary":
        return py ? `${e(n.then)} if ${e(n.cond)} else ${e(n.else)}` : `${wrap(e(n.cond), prec(n.cond) <= 2)} ? ${e(n.then)} : ${e(n.else)}`;
      case "call":
        if (n.name === "__in__") return `${e(n.args[0])} in ${e(n.args[1])}`;
        return `${n.name}(${n.args.map(e).join(", ")})`;
      case "mcall": return `${wrap(e(n.obj), prec(n.obj) < 20)}.${n.name}(${n.args.map(e).join(", ")})`;
      case "index": return `${wrap(e(n.obj), prec(n.obj) < 20)}[${e(n.index)}]`;
      case "prop": return `${wrap(e(n.obj), prec(n.obj) < 20)}.${n.name}`;
      case "incdec": return n.prefix ? `${n.op}${e(n.target)}` : `${e(n.target)}${n.op}`;
      default: return "__";
    }
  }

  const emit = (depth, text, node) => {
    lines.push(unit.repeat(depth) + text);
    if (node?.id && !(node.id in lineMap)) lineMap[node.id] = lines.length;
  };

  // A statement written inline (for headers in JavaScript)
  function inline(s) {
    if (!s) return "";
    if (s.type === "decl") return `${s.const ? "const" : "let"} ${s.name}${s.init ? ` = ${e(s.init)}` : ""}`;
    if (s.type === "assign") return `${e(s.target)} ${s.op} ${e(s.value)}`;
    if (s.type === "incr") return s.prefix ? `${s.op}${e(s.target)}` : `${e(s.target)}${s.op}`;
    if (s.type === "exprstmt") return e(s.expr);
    return "";
  }

  function body(list, depth) {
    const items = (list ?? []).filter(Boolean);
    if (!items.length && py) emit(depth, "pass");
    items.forEach((s) => stmt(s, depth));
  }

  function open(depth, head, node) {
    emit(depth, py ? `${head}:` : `${head} {`, node);
  }
  function close(depth) {
    if (!py) emit(depth, "}");
  }
  const semi = py ? "" : ";";

  function stmt(s, d) {
    switch (s.type) {
      case "comment":
        emit(d, `${py ? "#" : "//"} ${s.text ?? ""}`.trimEnd(), s);
        break;
      case "decl":
        emit(d, py ? `${s.name} = ${s.init ? e(s.init) : "None"}` : `${inline(s)}${semi}`, s);
        break;
      case "assign":
      case "incr":
        if (py && s.type === "incr") emit(d, `${e(s.target)} ${s.op === "++" ? "+=" : "-="} 1`, s);
        else emit(d, `${inline(s)}${semi}`, s);
        break;
      case "exprstmt":
        emit(d, `${e(s.expr)}${semi}`, s);
        break;
      case "print": {
        if (py) {
          const extra = [s.sep ? `sep=${e(s.sep)}` : "", s.end ? `end=${e(s.end)}` : ""].filter(Boolean);
          emit(d, `print(${[...s.items.map(e), ...extra].join(", ")})`, s);
        } else emit(d, `console.log(${s.items.map(e).join(", ")});`, s);
        break;
      }
      case "if":
        s.branches.forEach((b, i) => {
          if (py) emit(d, `${i === 0 ? "if" : "elif"} ${e(b.cond)}:`, i === 0 ? s : b);
          else emit(d, `${i === 0 ? "" : "} else "}if (${e(b.cond)}) {`, i === 0 ? s : b);
          body(b.body, d + 1);
        });
        if (s.orelse) {
          emit(d, py ? "else:" : "} else {");
          body(s.orelse, d + 1);
        }
        close(d);
        break;
      case "while":
        open(d, py ? `while ${e(s.cond)}` : `while (${e(s.cond)})`, s);
        body(s.body, d + 1);
        close(d);
        break;
      case "dowhile":
        emit(d, "do {", s);
        body(s.body, d + 1);
        emit(d, `} while (${e(s.cond)});`);
        break;
      case "for":
        open(d, `for (${inline(s.init)}; ${s.cond ? e(s.cond) : ""}; ${inline(s.update)})`, s);
        body(s.body, d + 1);
        close(d);
        break;
      case "forrange": {
        const start = e(s.start);
        const step = e(s.step);
        const args = step === "1" ? (start === "0" ? e(s.stop) : `${start}, ${e(s.stop)}`) : `${start}, ${e(s.stop)}, ${step}`;
        open(d, `for ${s.name} in range(${args})`, s);
        body(s.body, d + 1);
        break;
      }
      case "foreach":
        open(d, py ? `for ${s.name} in ${e(s.iter)}` : `for (const ${s.name} of ${e(s.iter)})`, s);
        body(s.body, d + 1);
        close(d);
        break;
      case "func": {
        const params = s.params.map((p) => p.name).join(", ");
        if (py && lines.length && lines[lines.length - 1] !== "") lines.push("");
        open(d, py ? `def ${s.name}(${params})` : `function ${s.name}(${params})`, s);
        body(s.body, d + 1);
        close(d);
        lines.push("");
        break;
      }
      case "return":
        emit(d, `return${s.value ? ` ${e(s.value)}` : ""}${semi}`, s);
        break;
      case "break":
      case "continue":
        emit(d, `${s.type}${semi}`, s);
        break;
      default:
        break;
    }
  }

  (program.body ?? []).forEach((s) => stmt(s, 0));
  while (lines.length && lines[lines.length - 1] === "") lines.pop();
  return { code: `${lines.join("\n")}\n`, lineMap };
}
