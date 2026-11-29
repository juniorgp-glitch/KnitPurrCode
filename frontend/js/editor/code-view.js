/**
 * Code view: a plain <textarea> (native editing, undo, IME, screen readers) layered over a
 * highlighted <pre>, with a line-number gutter and error / warning markers per line. Lines can also
 * be marked as new / changed (green, like a git diff) for the teacher's live view.
 */
import { escapeHtml, html, qs, render } from "../utils/dom.js";

const KEYWORDS = new Set([
  "int", "float", "double", "char", "bool", "void", "long", "short", "unsigned", "signed", "const", "auto",
  "if", "else", "while", "for", "do", "return", "break", "continue", "true", "false", "using", "namespace",
  "string", "vector", "std", "size_t", "struct", "switch", "case",
]);
const CONSOLE = new Set(["printf", "scanf", "cout", "cin", "endl", "getline", "puts", "putchar", "getchar"]);
const PY_KEYWORDS = new Set(["def", "return", "if", "elif", "else", "for", "while", "in", "range", "and", "or", "not", "True", "False", "None", "break", "continue", "pass", "import", "from", "global", "lambda", "is"]);
const PY_CONSOLE = new Set(["print", "input"]);
const JS_KEYWORDS = new Set(["let", "const", "var", "function", "return", "if", "else", "for", "while", "do", "of", "in", "true", "false", "null", "undefined", "break", "continue", "new", "typeof"]);
const JS_CONSOLE = new Set(["console", "log", "prompt"]);

export function highlight(code, lang = "c") {
  const out = [];
  const py = lang === "py";
  const kws = py ? PY_KEYWORDS : lang === "js" ? JS_KEYWORDS : KEYWORDS;
  const io = py ? PY_CONSOLE : lang === "js" ? JS_CONSOLE : CONSOLE;
  // Python comments start with #; in C / C++ a # line is the preprocessor
  const re = py
    ? /(#[^\n]*)|(\u0000)|("(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?)|(\b\d[\w.]*\b|\.\d+\w*)|([A-Za-z_]\w*)|(\s+)|([^\sA-Za-z_\d"'#]+)/gm
    : /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|(^[ \t]*#[^\n]*)|("(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?)|(\b\d[\w.]*\b|\.\d+\w*)|([A-Za-z_]\w*)|(\s+)|([^\sA-Za-z_\d"'/#]+|[/#])/gm;
  let m;
  while ((m = re.exec(code))) {
    const [text, comment, pp, str, num, ident] = m;
    if (comment) out.push(`<span class="tk-comment">${escapeHtml(text)}</span>`);
    else if (pp) out.push(`<span class="tk-pp">${escapeHtml(text)}</span>`);
    else if (str) out.push(`<span class="tk-str">${escapeHtml(text)}</span>`);
    else if (num) out.push(`<span class="tk-num">${escapeHtml(text)}</span>`);
    else if (ident) {
      const cls = kws.has(text) ? "tk-kw" : io.has(text) ? "tk-io" : code[m.index + text.length] === "(" ? "tk-fn" : "";
      out.push(cls ? `<span class="${cls}">${escapeHtml(text)}</span>` : escapeHtml(text));
    } else out.push(escapeHtml(text));
  }
  return out.join("");
}

export function createCodeView(container, { label, onInput, onGutterClick, lang = "c", readonly = false } = {}) {
  render(
    container,
    html`<div class="code-view ${readonly ? "code-view--readonly" : ""}">
      <div class="code-view__gutter" aria-hidden="true"></div>
      <div class="code-view__scroller">
        <div class="code-view__bands" aria-hidden="true"></div>
        <pre class="code-view__highlight" aria-hidden="true"><code></code></pre>
        <textarea class="code-view__input" spellcheck="false" autocapitalize="off" autocomplete="off" wrap="off" aria-label="${label}" ${readonly ? "readonly" : ""}></textarea>
      </div>
    </div>`,
  );
  const root = qs(".code-view", container);
  const gutter = qs(".code-view__gutter", root);
  const pre = qs(".code-view__highlight code", root);
  const input = qs(".code-view__input", root);
  const scroller = qs(".code-view__scroller", root);
  const bands = qs(".code-view__bands", root);
  let marks = new Map();
  let lineClasses = new Map(); // line -> "new" | "changed" | "latest"
  let breakpoints = new Set(); // debugger: lines with a breakpoint (red dot)
  let execLine = 0; // debugger: line about to run (yellow arrow)

  const paint = () => {
    const value = input.value;
    pre.innerHTML = `${highlight(value, lang)}\n`;
    const lines = value.split("\n").length;
    gutter.innerHTML = Array.from({ length: lines }, (_, i) => {
      const mark = marks.get(i + 1);
      const diff = lineClasses.get(i + 1);
      const bp = breakpoints.has(i + 1) ? "has-bp" : "";
      const exec = execLine === i + 1 ? "is-exec" : "";
      return `<span class="code-view__line ${mark ? `is-${mark.severity}` : ""} ${diff ? `is-${diff}` : ""} ${bp} ${exec}" data-line="${i + 1}" ${mark ? `title="${escapeHtml(mark.message)}"` : ""}>${i + 1}</span>`;
    }).join("");
    // Green bands behind new / changed lines (git-style), aligned with the text lines
    const lineHeight = parseFloat(getComputedStyle(input).lineHeight) || 20;
    const top = parseFloat(getComputedStyle(input).paddingTop) || 0;
    const bandList = [...lineClasses];
    if (execLine) bandList.push([execLine, "exec"]);
    bands.innerHTML = bandList
      .filter(([line]) => line <= lines)
      .map(([line, kind]) => `<span class="code-view__band is-${kind}" style="top:${top + (line - 1) * lineHeight}px;height:${lineHeight}px"></span>`)
      .join("");
    input.style.height = "auto";
    input.style.height = `${Math.max(input.scrollHeight, scroller.clientHeight)}px`;
    input.style.width = "auto";
    input.style.width = `${Math.max(input.scrollWidth, scroller.clientWidth)}px`;
  };

  // ── autocomplete (the classic Tab of code editors) ──
  const words = lang === "py" ? [...PY_KEYWORDS, ...PY_CONSOLE, "len", "int", "str", "float", "range", "append"] : lang === "js" ? [...JS_KEYWORDS, ...JS_CONSOLE, "Number", "length", "push", "Math"] : [...KEYWORDS, ...CONSOLE];
  const ac = document.createElement("ul");
  ac.className = "cv-ac";
  ac.hidden = true;
  ac.setAttribute("role", "listbox");
  scroller.append(ac);
  let acItems = [];
  let acIndex = 0;
  const closeAc = () => {
    ac.hidden = true;
    acItems = [];
  };
  function prefixAtCaret() {
    const before = input.value.slice(0, input.selectionStart);
    const m = before.match(/[A-Za-z_]\w*$/);
    if (!m || /\w/.test(input.value[input.selectionStart] ?? "")) return null;
    return { word: m[0], before };
  }
  function updateAc() {
    const p = readonly ? null : prefixAtCaret();
    if (!p) return closeAc();
    const counts = new Map();
    (input.value.match(/[A-Za-z_]\w*/g) ?? []).forEach((w) => counts.set(w, (counts.get(w) ?? 0) + 1));
    const own = [...counts.keys()].filter((w) => w !== p.word || counts.get(w) > 1);
    acItems = [...new Set([...own, ...words])].filter((w) => w.startsWith(p.word) && w !== p.word).sort((a, b) => a.length - b.length || a.localeCompare(b)).slice(0, 6);
    if (!acItems.length) return closeAc();
    acIndex = 0;
    const lines = p.before.split("\n");
    const cs = getComputedStyle(input);
    const lineHeight = parseFloat(cs.lineHeight) || 20;
    const charW = (parseFloat(cs.fontSize) || 14) * 0.6;
    ac.style.top = `${(parseFloat(cs.paddingTop) || 0) + lines.length * lineHeight}px`;
    ac.style.left = `${(parseFloat(cs.paddingLeft) || 0) + (lines[lines.length - 1].length - p.word.length) * charW}px`;
    ac.innerHTML = acItems.map((w, i) => `<li role="option" data-ac="${escapeHtml(w)}" class="${i === 0 ? "is-active" : ""}"><b>${escapeHtml(p.word)}</b>${escapeHtml(w.slice(p.word.length))}</li>`).join("");
    ac.hidden = false;
  }
  function acceptAc(word) {
    const p = prefixAtCaret();
    if (!p) return closeAc();
    input.setRangeText(word, input.selectionStart - p.word.length, input.selectionStart, "end");
    closeAc();
    input.dispatchEvent(new Event("input"));
  }
  ac.addEventListener("mousedown", (event) => {
    const li = event.target.closest("[data-ac]");
    if (li) {
      event.preventDefault();
      acceptAc(li.dataset.ac);
    }
  });
  input.addEventListener("blur", () => setTimeout(closeAc, 150));

  input.addEventListener("input", (event) => {
    paint();
    onInput?.(input.value);
    if (event.isTrusted) updateAc();
  });
  input.addEventListener("keydown", (event) => {
    if (readonly) return;
    if (!ac.hidden && acItems.length) {
      if (event.key === "Tab" || event.key === "Enter") {
        event.preventDefault();
        acceptAc(acItems[acIndex]);
        return;
      }
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        acIndex = (acIndex + (event.key === "ArrowDown" ? 1 : acItems.length - 1)) % acItems.length;
        [...ac.children].forEach((li, i) => li.classList.toggle("is-active", i === acIndex));
        return;
      }
      if (event.key === "Escape") {
        closeAc();
        return;
      }
    }
    // Tab inserts 4 spaces (Esc then Tab leaves the editor, like most code editors)
    if (event.key === "Tab" && !event.shiftKey && !input.dataset.escaped) {
      event.preventDefault();
      const { selectionStart: s, selectionEnd: e } = input;
      input.setRangeText("    ", s, e, "end");
      input.dispatchEvent(new Event("input"));
    } else if (event.key === "Escape") {
      input.dataset.escaped = "1";
    } else if (event.key === "Enter") {
      // Keep indentation of the current line (+4 after "{")
      const { selectionStart: s } = input;
      const lineStart = input.value.lastIndexOf("\n", s - 1) + 1;
      const current = input.value.slice(lineStart, s);
      let indent = current.match(/^\s*/)[0];
      if (current.trimEnd().endsWith("{")) indent += "    ";
      event.preventDefault();
      input.setRangeText(`\n${indent}`, s, input.selectionEnd, "end");
      input.dispatchEvent(new Event("input"));
    } else if (event.key === "}" ) {
      const { selectionStart: s } = input;
      const lineStart = input.value.lastIndexOf("\n", s - 1) + 1;
      const before = input.value.slice(lineStart, s);
      if (/^\s{4,}$/.test(before)) {
        event.preventDefault();
        input.setRangeText(`${before.slice(4)}}`, lineStart, s, "end");
        input.dispatchEvent(new Event("input"));
      }
    }
  });
  input.addEventListener("blur", () => delete input.dataset.escaped);
  // Debugger: clicking a line number toggles a breakpoint
  gutter.addEventListener("click", (event) => {
    const line = event.target.closest("[data-line]");
    if (line && onGutterClick) onGutterClick(Number(line.dataset.line));
  });
  // The line numbers scroll together with the code
  scroller.addEventListener("scroll", () => {
    gutter.scrollTop = scroller.scrollTop;
  });
  new ResizeObserver(paint).observe(scroller);

  return {
    input,
    get value() {
      return input.value;
    },
    setValue(value) {
      if (input.value === value) return;
      const { selectionStart, selectionEnd, scrollTop } = input;
      input.value = value;
      if (document.activeElement === input) input.setSelectionRange(selectionStart, selectionEnd);
      scroller.scrollTop = scrollTop;
      paint();
    },
    /** marks: [{ line, severity: "error" | "warning", message }] */
    setMarks(list) {
      marks = new Map();
      list.forEach((m) => {
        if (!marks.has(m.line) || m.severity === "error") marks.set(m.line, m);
      });
      paint();
    },
    /** classes: Map(line -> "new" | "changed" | "latest") — git-style marks in the gutter */
    setLineClasses(classes) {
      lineClasses = classes instanceof Map ? classes : new Map();
      paint();
    },
    revealLine(line) {
      const lineHeight = parseFloat(getComputedStyle(input).lineHeight) || 20;
      scroller.scrollTop = Math.max(0, (line - 3) * lineHeight);
    },
    setBreakpoints(lines) {
      breakpoints = new Set(lines);
      paint();
    },
    /** Line about to run in the debugger (0 = none); scrolls it into view */
    setExecLine(line) {
      execLine = line || 0;
      paint();
      if (execLine) {
        const lineHeight = parseFloat(getComputedStyle(input).lineHeight) || 20;
        const y = (execLine - 1) * lineHeight;
        if (y < scroller.scrollTop || y > scroller.scrollTop + scroller.clientHeight - lineHeight * 2) scroller.scrollTop = Math.max(0, y - lineHeight * 3);
      }
    },
    /** Line of the text cursor (F9 toggles a breakpoint there) */
    cursorLine: () => input.value.slice(0, input.selectionStart).split("\n").length,
    /** Repaint (after a zoom change: line height and sizes change) */
    refresh: () => paint(),
    focus() {
      input.focus();
    },
    hasFocus: () => document.activeElement === input,
  };
}
