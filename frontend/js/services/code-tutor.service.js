/**
 * Layer 3: MichiCode, the programming tutor (separate from the landing FAQ assistant).
 *
 * - Explains blocks, compiler/runtime errors and concepts from the editor's own knowledge
 *   base (explain.* / diag.* / runtime.* texts, in the user's language).
 * - Progressive hints (1 → 3) come from the server, one at a time, never the solution.
 * - Inside an exercise every exchange goes through POST /api/tutor so it is rate-limited,
 *   saved on the live session and visible to the teacher. If the organisers' AI key is
 *   configured on the server, free questions get an AI answer under the same rules.
 */
import * as learningApi from "../api/learning.api.js";
import { STORAGE_KEYS } from "../config/constants.js";
import { describeDiagnostic, describeRuntime, explainNode } from "../editor/diagnostics.js";
import { getLocale, t } from "../i18n/index.js";
import { session } from "../utils/storage.js";

export const TUTOR_MODES = ["explain", "hint", "review"];

const key = (courseId) => `${STORAGE_KEYS.tutorChat}.${courseId}`;

export function loadConversation(courseId) {
  return session.get(key(courseId), []);
}

export function saveConversation(courseId, messages) {
  session.set(key(courseId), messages.slice(-60));
}

export function clearConversation(courseId) {
  session.remove(key(courseId));
}

/** Concepts the free-question matcher recognises (keywords in es / ca / en). */
const CONCEPTS = [
  { key: "printf", words: ["printf", "mostrar", "imprimir", "print", "pantalla", "%d", "%f", "format"] },
  { key: "scanf", words: ["scanf", "leer", "llegir", "read", "teclado", "teclat", "input", "&"] },
  { key: "cout", words: ["cout", "<<", "endl"] },
  { key: "cin", words: ["cin", ">>", "getline"] },
  { key: "include", words: ["include", "librer", "llibrer", "library", "stdio", "iostream", "header"] },
  { key: "decl", words: ["variable", "int", "float", "double", "char", "tipo", "tipus", "type", "declar"] },
  { key: "declConst", words: ["const", "constant"] },
  { key: "define", words: ["define"] },
  { key: "declArray", words: ["array", "vector", "lista", "llista", "list", "[", "posici", "índice", "index"] },
  { key: "declVector", words: ["push_back", "size()", "vector"] },
  { key: "assign", words: ["asign", "assign", "+=", "guardar", "desar"] },
  { key: "if", words: ["if", "else", "condici", "condition", "si "] },
  { key: "while", words: ["while", "mientras", "mentre", "infinit"] },
  { key: "for", words: ["for", "bucle", "loop", "repet", "vuelta", "volta"] },
  { key: "func", words: ["funci", "function", "parámetro", "paràmetre", "parameter", "llamar", "cridar", "call"] },
  { key: "return", words: ["return", "devolver", "retornar"] },
  { key: "binMod", words: ["%", "resto", "residu", "remainder", "módulo", "modulo", "par", "parell", "even"] },
  { key: "binDiv", words: ["divisi", "/", "decimal"] },
  { key: "bin", words: ["operador", "operator", "&&", "||", "==", "compar"] },
  { key: "break", words: ["break", "salir", "sortir"] },
  { key: "comment", words: ["comentario", "comentari", "comment"] },
];

/** Which explanation helps with each diagnostic / runtime error code. */
const ERROR_CONCEPT = {
  scanf_needs_amp: "scanf", scanf_double: "scanf", scanf_type: "scanf", scanf_amp_array: "scanf",
  format_type: "printf", format_count: "printf", format_cpp_string: "cout",
  missing_header: "include", needs_std: "using", int_division: "binDiv", mod_float: "binMod",
  step_limit: "while", output_limit: "while", out_of_bounds: "declArray", uninitialized: "decl",
  uninitialized_element: "declArray", undeclared: "decl", assign_in_condition: "if", div_zero: "binDiv",
  stack_overflow: "func", missing_return_value: "return", missing_return: "return", no_main: "funcMain",
  empty_slot: "slot", break_outside_loop: "break", assign_const: "declConst",
};

function conceptText(conceptKey) {
  const text = t(`explain.${conceptKey}`);
  return text === `explain.${conceptKey}` ? "" : text;
}

function normalise(text) {
  return String(text).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
}

export function explainConceptQuestion(message) {
  const text = ` ${normalise(message)} `;
  const scored = CONCEPTS.map((c) => ({ c, score: c.words.filter((w) => text.includes(normalise(w))).length })).filter((s) => s.score > 0);
  scored.sort((a, b) => b.score - a.score);
  if (!scored.length) return t("tutor.local.unknown");
  return scored.slice(0, 2).map((s) => conceptText(s.c.key)).filter(Boolean).join("\n\n");
}

export function explainError(error, { runtime = false } = {}) {
  const message = runtime ? describeRuntime(error) : describeDiagnostic(error);
  const code = runtime ? error.code : error.code.replace(/^syntax_/, "");
  const concept = ERROR_CONCEPT[error.code] ?? ERROR_CONCEPT[code];
  const parts = [error.line ? t("tutor.local.errorAt", { line: error.line, message }) : message];
  if (error.code.startsWith("syntax_")) parts.push(t("tutor.local.syntaxTip"));
  if (concept) parts.push(conceptText(concept));
  return parts.filter(Boolean).join("\n\n");
}

export function explainSelection(selection) {
  if (!selection) return t("tutor.local.noSelection");
  const parts = [t("tutor.local.blockIs", { code: selection.code.split("\n")[0] })];
  const text = explainNode(selection.node);
  if (text) parts.push(text);
  if (selection.error) parts.push(t("tutor.local.blockError", { message: selection.error }));
  return parts.join("\n\n");
}

/** Summary of where the student is: compile errors, failing tests, next step. */
export function reviewState({ diagnostics = [], lastRun = null, lastResult = null }) {
  const errors = diagnostics.filter((d) => d.severity === "error");
  const warnings = diagnostics.filter((d) => d.severity === "warning");
  if (errors.length) return [t("tutor.local.reviewErrors", { count: errors.length }), explainError(errors[0])].join("\n\n");
  if (lastRun?.error) return explainError(lastRun.error, { runtime: true });
  if (lastResult && !lastResult.passed) {
    const failing = lastResult.tests.filter((x) => !x.passed);
    const visible = failing.find((x) => !x.hidden);
    const parts = [t("tutor.local.reviewTests", { failed: failing.length, total: lastResult.tests.length })];
    if (visible) parts.push(t("tutor.local.reviewExample", { input: visible.stdin || "∅", expected: visible.expected, got: visible.got || "∅" }));
    const missing = lastResult.requirements.filter((r) => !r.passed);
    if (missing.length) parts.push(t("tutor.local.reviewRequirements", { count: missing.length }));
    parts.push(t("tutor.local.reviewNext"));
    return parts.join("\n\n");
  }
  if (lastResult?.passed) return t("tutor.local.reviewPassed");
  if (warnings.length) return [t("tutor.local.reviewWarnings", { count: warnings.length }), explainError(warnings[0])].join("\n\n");
  return t("tutor.local.reviewClean");
}

/** Deterministic answer built from the editor's knowledge base. */
export function localAnswer({ mode, message, selection, state }) {
  if (mode === "block") return explainSelection(selection);
  if (mode === "error") {
    const err = state?.diagnostics?.find((d) => d.severity === "error") ?? (state?.lastRun?.error ? { ...state.lastRun.error, runtime: true } : null);
    if (!err) return t("tutor.local.noErrors");
    return explainError(err, { runtime: Boolean(err.runtime) });
  }
  if (mode === "review") return reviewState(state ?? {});
  if (mode === "hint") return t("tutor.local.hintNeedsExercise");
  return explainConceptQuestion(message);
}

/**
 * Ask MichiCode. Inside the editor (exercise or project) the request goes to the server;
 * in the classroom panel (no exercise) the local answer is used.
 */
export async function ask({ message, mode, context, selection = null, state = null, code = "" }) {
  const answer = localAnswer({ mode, message, selection, state });
  if (!context?.exercise) {
    // Classroom chatbot: the server still checks for "solve it for me" requests (and reports them)
    if (context?.course && context.isStudent) {
      const check = await learningApi.tutorIntegrity({ course: context.course, message, locale: getLocale() });
      if (check.blocked) return { text: check.reply, source: "integrity", blocked: true };
      if (check.guarded) return { text: check.reply, source: "guard" };
    }
    await new Promise((resolve) => setTimeout(resolve, 350));
    return { text: answer, source: "local" };
  }
  const reply = await learningApi.askTutor({
    exercise: context.exercise,
    course: context.course,
    lang: context.lang,
    mode,
    message,
    locale: getLocale(),
    localAnswer: answer,
    code,
  });
  return { text: reply.reply, source: reply.source, hintLevel: reply.hintLevel, blocked: Boolean(reply.blocked) };
}

export const tutorHistory = (exercise) => learningApi.tutorHistory(exercise);
