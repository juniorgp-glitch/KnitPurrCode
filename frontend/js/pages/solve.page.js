/**
 * Layer 1 (pages): solution editor ("Solución").
 *   /solve.html?exercise=pc1-ovillos           graded challenge
 *   /solve.html?project=pr-1&course=k-pc1      free project (sandbox, saved with the project)
 *
 * Brief (statement · results · history) | block editor + console | MichiCode.
 * While a student works, the code is synced (debounced) to their live session: the server
 * compiles it, returns the diagnostics and the teacher sees the same thing in real time.
 */
import { InlineLoader } from "../components/yarn-loader.js";
import { icon } from "../components/icons.js";
import { LanguageSelect } from "../components/language-select.js";
import { ThemeToggle, TutorialButton, wireShellControls } from "../components/navbar.js";
import { DiffView, HistoryList, LevelBadge, Results, Statement } from "../components/solve/brief.js";
import { createCompileOverlay } from "../components/solve/compile-overlay.js";
import { createDebugger } from "../components/solve/debugger.js";
import { richText } from "../components/workspace/code-tutor.js";
import { explainError, explainSelection } from "../services/code-tutor.service.js";
import { mountMichiPanel } from "../components/solve/michicode-panel.js";
import { toast } from "../components/toast.js";
import { mountUserMenu } from "../components/user-menu.js";
import { MASCOT, ROUTES, STORAGE_KEYS } from "../config/constants.js";
import { describeDiagnostic, describeRuntime } from "../editor/diagnostics.js";
import { createBlockEditor } from "../editor/editor.js";
import { t } from "../i18n/index.js";
import { errorMessage, getCurrentUser, refreshUser, requireAuth, updateProfile } from "../services/auth.service.js";
import { getCourseInfo } from "../services/classroom.service.js";
import { getProject, saveProjectCode } from "../services/coursework.service.js";
import { getExercise, getSubmission, leaveLive, mySubmissions, pushLive, reportRun, runCode, submitCode } from "../services/learning.service.js";
import { escapeHtml, html, qs, qsa, render } from "../utils/dom.js";
import { local } from "../utils/storage.js";

const DEFAULT_PROGRAM = {
  c: "#include <stdio.h>\n\nint main() {\n    printf(\"Hola, MichiCode\\n\");\n    return 0;\n}\n",
  cpp: "#include <iostream>\nusing namespace std;\n\nint main() {\n    cout << \"Hola, MichiCode\" << endl;\n    return 0;\n}\n",
};

function ErrorState(message) {
  return html`<div class="ws-error container"><img src="${MASCOT.sad}" alt="" width="200" height="230"><h1>${t("solve.unavailable")}</h1><p>${message}</p><a class="btn btn--primary" href="${ROUTES.classrooms}">${icon("arrowLeft")} ${t("ws.back")}</a></div>`;
}

export async function initSolvePage() {
  if (!requireAuth()) return;
  const user = getCurrentUser();
  const isStudent = user.role === "student";
  const params = new URLSearchParams(location.search);
  const slug = params.get("exercise");
  const projectId = params.get("project");
  const root = qs("#solve");

  let exercise = null;
  let project = null;
  let course;
  try {
    if (slug) {
      exercise = await getExercise(slug);
      course = await getCourseInfo(exercise.course, user);
    } else if (projectId) {
      project = await getProject(projectId);
      course = await getCourseInfo(project.courseId, user);
    } else {
      throw Object.assign(new Error(), { code: "exercise_not_found" });
    }
  } catch (error) {
    render(root, ErrorState(errorMessage(error)));
    return;
  }

  const sandbox = !exercise;
  const lang = exercise?.lang ?? course.language ?? "c";
  const liveSlug = exercise ? exercise.slug : `project:${project.id}`;
  const canEdit = sandbox ? project.ownerId === user.id : true;
  const canSubmit = isStudent && !sandbox;
  const draftKey = `${STORAGE_KEYS.drafts}.${user.id}.${liveSlug}`;
  const title = exercise ? exercise.title : project.title;
  document.title = `${title} · KnitPurrCode`;
  const backHref = `${ROUTES.classroom}?id=${course.id}#${sandbox ? "projects" : "practice"}`;

  const initialCode = exercise
    ? exercise.savedCode ?? local.get(draftKey) ?? exercise.starter
    : project.code ?? local.get(draftKey) ?? DEFAULT_PROGRAM[lang];

  render(
    root,
    html`<header class="solve-header">
      <a class="btn btn--ghost btn--sm" href="${backHref}">${icon("arrowLeft")} <span class="hide-sm">${course.name}</span></a>
      <img class="solve-header__cat" src="${MASCOT.loop}" alt="" width="640" height="786">
      <div class="solve-header__title">
        <span class="solve-header__eyebrow">${sandbox ? t("solve.project") : t("solve.challenge")}</span>
        <h1>${title}</h1>
      </div>
      <div class="solve-header__meta">${exercise ? LevelBadge(exercise.level) : ""}</div>
      <div class="solve-header__actions">
        ${TutorialButton()}
        <button type="button" class="btn btn--ghost btn--sm solve-header__info" data-toggle="brief" aria-controls="solve-brief" aria-expanded="true" title="${t("solve.toggleBrief")}" aria-label="${t("solve.toggleBrief")}">${icon("sidebar")}<span>Info</span></button>
        ${LanguageSelect({ id: "solve-lang" })}
        ${ThemeToggle()}
        ${isStudent ? html`<button type="button" class="btn btn--ghost btn--sm solve-header__context" data-context-toggle aria-pressed="${String(user.prefs?.tutorContext ?? true)}" title="${t("michi.contextualText")}">${icon("lightbulb")}<span>${t("michi.contextual")}</span></button>` : ""}
        <button type="button" class="btn btn--ghost btn--icon solve-header__michi" data-toggle="tutor" aria-controls="solve-tutor" aria-expanded="false" title="${t("michi.open")}" aria-label="${t("michi.open")}"><img src="${MASCOT.face.normal}" alt="" width="26" height="26"><span class="chat-bubble chat-bubble--corner" aria-hidden="true">${t("faq.bubbleShort")}</span></button>
        <div class="solve-header__account"></div>
      </div>
    </header>
    <div class="solve-body" data-brief="open" data-tutor="closed">
      <aside class="solve-brief" id="solve-brief" aria-label="${t("solve.brief")}">
        <div class="tabs solve-tabs" role="tablist">
          <button type="button" role="tab" data-tab="statement" aria-selected="true">${t("solve.tabs.statement")}</button>
          <button type="button" role="tab" data-tab="results" aria-selected="false">${t("solve.tabs.results")}</button>
          ${isStudent && !sandbox ? html`<button type="button" role="tab" data-tab="history" aria-selected="false">${t("solve.tabs.history")}</button>` : ""}
        </div>
        <div class="solve-brief__content" tabindex="-1"></div>
      </aside>
      <main class="solve-main" id="main">
        <div class="solve-editor"></div>
        <div class="solve-splitter" role="separator" aria-orientation="horizontal" tabindex="0" aria-label="${t("solve.resizeConsole")}" title="${t("solve.resizeConsole")}"><span></span></div>
        <section class="console" aria-label="${t("solve.console")}">
          <div class="console__bar">
            <button type="button" class="btn btn--primary" data-run>${icon("play")} ${t("solve.run")}</button>
            <button type="button" class="btn btn--outline btn--debug" data-debug title="${t("debug.startTitle")}">${icon("bug")} ${t("debug.start")} <kbd>F5</kbd></button>
            ${canSubmit ? html`<button type="button" class="btn btn--accent" data-submit>${icon("upload")} ${t("solve.submit")}</button>` : ""}
            ${!isStudent && !sandbox ? html`<span class="small muted">${t("solve.teacherNote")}</span>` : ""}
            <span class="console__status" role="status" aria-live="polite"></span>
            <span class="console__sync small muted" aria-live="polite"></span>
          </div>
          <div class="dbg-host" hidden></div>
          <div class="console__grid">
            <div class="console__out"><span class="example__label">${t("solve.terminal")}</span><pre class="io-block console__pre" tabindex="0" aria-label="${t("solve.terminal")}"></pre>
              <details class="console__stdin"><summary>${t("solve.stdinOptional")}</summary><textarea class="input" rows="3" spellcheck="false" placeholder="${t("solve.stdinPh")}"></textarea></details></div>
            <img class="console__mascot" src="${MASCOT.normal}" alt="" width="150" height="170">
          </div>
          <div class="console__problems"></div>
        </section>
      </main>
      <aside class="solve-tutor" id="solve-tutor" aria-label="${t("michi.title")}"></aside>
    </div>`,
  );

  const body = qs(".solve-body", root);
  const briefContent = qs(".solve-brief__content", root);
  const stdinEl = qs(".console__stdin textarea", root);
  const outEl = qs(".console__pre", root);
  const statusEl = qs(".console__status", root);
  const syncEl = qs(".console__sync", root);
  const problemsEl = qs(".console__problems", root);
  const mascotEl = qs(".console__mascot", root);
  mountUserMenu(qs(".solve-header__account", root), { compact: true });
  enableConsoleResize(qs(".solve-splitter", root), qs(".solve-editor", root), [stdinEl, outEl]);
  wireShellControls(qs(".solve-header", root));

  const state = { diagnostics: [], lastRun: null, lastResult: null, tab: "statement", history: [], picked: [] };
  // No predefined input by default: the program asks for its values in the terminal

  // ── editor ──
  let screenReady = false; // the editor calls onView while it is being created
  const editor = createBlockEditor(qs(".solve-editor", root), {
    lang,
    code: initialCode,
    readonly: !canEdit,
    onChange: (code) => onCodeChange(code),
    onSelect: () => michi.refreshContext(),
    onRun: () => run(),
    onView: () => syncScreen(),
  });
  screenReady = true;

  // ── MichiCode ──
  const prefs = user.prefs ?? {};
  const michi = mountMichiPanel(qs("#solve-tutor", root), {
    context: isStudent ? { exercise: liveSlug, course: course.id, lang } : null,
    enabled: prefs.tutorContext ?? true,
    readonly: !isStudent,
    getState: () => state,
    getSelection: () => editor.selection(),
    getCode: () => editor.getCode(),
    onToggleContext: (value) => updateProfile({ prefs: { tutorContext: value } }).catch(() => {}),
  });
  // Hovering the light bulb shows MichiCode's explanation of the selected block (or the current error)
  const bulb = qs("[data-context-toggle]", root);
  if (bulb) {
    const pop = document.createElement("div");
    pop.className = "ctx-pop";
    pop.hidden = true;
    pop.setAttribute("role", "tooltip");
    document.body.append(pop);
    const showPop = () => {
      const selection = editor.selection();
      const error = state.diagnostics?.find((d) => d.severity === "error");
      const text = selection ? explainSelection(selection) : error ? explainError(error) : t("michi.idle");
      render(pop, html`<div class="ctx-pop__head"><img src="${MASCOT.face.normal}" alt="" width="26" height="26"><strong>${selection ? t("michi.cardBlock") : error ? t("michi.cardError") : t("michi.title")}</strong></div>${richText(text)}`);
      const r = bulb.getBoundingClientRect();
      pop.hidden = false;
      pop.style.top = `${r.bottom + 8}px`;
      pop.style.left = `${Math.max(12, Math.min(window.innerWidth - pop.offsetWidth - 12, r.left + r.width / 2 - pop.offsetWidth / 2))}px`;
    };
    const hidePop = () => (pop.hidden = true);
    bulb.addEventListener("mouseenter", showPop);
    bulb.addEventListener("focus", showPop);
    bulb.addEventListener("mouseleave", hidePop);
    bulb.addEventListener("blur", hidePop);
  }
  // Contextual help: a button in the top bar (not inside the chat)
  qs("[data-context-toggle]", root)?.addEventListener("click", (event) => {
    const on = !michi.isContextual();
    michi.setContextual(on);
    event.currentTarget.setAttribute("aria-pressed", String(on));
    if (on) toggle("tutor", true);
  });

  // ── panels open / closed (they push the layout, never overlap) ──
  function toggle(panel, open) {
    const attr = panel === "brief" ? "brief" : "tutor";
    const next = open ?? body.dataset[attr] !== "open";
    body.dataset[attr] = next ? "open" : "closed";
    qsa(`[data-toggle="${panel}"]`, root).forEach((b) => b.setAttribute("aria-expanded", String(next)));
    if (panel === "tutor" && next) setTimeout(() => michi.focus(), 300);
    syncScreen();
  }
  root.addEventListener("click", (event) => {
    const tg = event.target.closest("[data-toggle]");
    if (tg) toggle(tg.dataset.toggle);
    if (event.target.closest("[data-michi-close]")) toggle("tutor", false);
  });
  if (window.matchMedia("(max-width: 900px)").matches) toggle("brief", false);

  // ── brief tabs ──
  async function showTab(tab) {
    state.tab = tab;
    qsa("[data-tab]", root).forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === tab)));
    if (tab === "statement") render(briefContent, sandbox ? Statement(null, { sandbox: true }) : Statement(exercise));
    else if (tab === "results") render(briefContent, Results(withLabels(state.lastResult)));
    else if (tab === "history") await renderHistory();
    syncScreen();
  }

  function withLabels(result) {
    if (!result || !exercise) return result;
    const labels = new Map(exercise.requirements.map((r) => [r.id, r.label]));
    return { ...result, requirements: result.requirements.map((r) => ({ ...r, label: labels.get(r.id) ?? r.id })) };
  }

  async function renderHistory() {
    render(briefContent, InlineLoader());
    try {
      state.history = await mySubmissions(exercise.slug);
    } catch (error) {
      render(briefContent, html`<p class="form-alert form-alert--error is-visible">${errorMessage(error)}</p>`);
      return;
    }
    state.picked = state.picked.filter((id) => state.history.some((s) => s.id === id));
    render(briefContent, html`${HistoryList(state.history, state.picked)}<div class="history-detail"></div>`);
    if (state.picked.length === 2) await renderDiff();
  }

  async function renderDiff() {
    const detail = qs(".history-detail", briefContent);
    const [a, b] = await Promise.all(state.picked.map((id) => getSubmission(id)));
    const [older, newer] = a.version < b.version ? [a, b] : [b, a];
    render(detail, DiffView(older, newer));
  }

  briefContent.addEventListener("click", async (event) => {
    const use = event.target.closest("[data-use-input]");
    if (use) {
      stdinEl.value = exercise.examples[Number(use.dataset.useInput)].stdin;
    stdinEl.closest("details")?.setAttribute("open", "");
      stdinEl.focus();
      return;
    }
    const line = event.target.closest("[data-line]");
    if (line) {
      editor.revealLine(Number(line.dataset.line));
      return;
    }
    const version = event.target.closest("[data-version]");
    if (version) {
      const sub = await getSubmission(version.dataset.version);
      const detail = qs(".history-detail", briefContent);
      render(detail, html`<div class="version-view">
        <div class="version-view__head"><strong>${t("solve.version", { n: sub.version })}</strong>
          <button type="button" class="btn btn--outline btn--sm" data-restore="${sub.id}">${icon("undo")} ${t("solve.restore")}</button></div>
        ${Results(withLabels({ ...sub, compile: { ok: sub.compileOk, diagnostics: sub.diagnostics } }))}
      </div>`);
      return;
    }
    const restore = event.target.closest("[data-restore]");
    if (restore) {
      const sub = await getSubmission(restore.dataset.restore);
      editor.setCode(sub.code);
      toast(t("solve.restored", { n: sub.version }));
    }
  });
  briefContent.addEventListener("change", async (event) => {
    const pick = event.target.closest("[data-pick]");
    if (!pick) return;
    const id = Number(pick.dataset.pick);
    state.picked = pick.checked ? [...state.picked.filter((x) => x !== id), id].slice(-2) : state.picked.filter((x) => x !== id);
    await renderHistory();
  });
  qsa("[data-tab]", root).forEach((b) => b.addEventListener("click", () => showTab(b.dataset.tab)));

  // ── live sync (student) and drafts ──
  let liveTimer = null;
  let liveSeq = 0;
  function onCodeChange(code) {
    local.set(draftKey, code);
    if (sandbox && canEdit) saveProjectCode(project.id, user, code).catch(() => {});
    if (!isStudent) return;
    clearTimeout(liveTimer);
    syncEl.textContent = t("solve.syncing");
    liveTimer = setTimeout(async () => {
      const seq = ++liveSeq;
      try {
        const selection = editor.selection();
        const res = await pushLive({
          exercise: liveSlug,
          course: sandbox ? course.id : undefined,
          lang: sandbox ? lang : undefined,
          code: editor.getCode(),
          selected: selection?.code?.split("\n")[0] ?? "",
          screen: screenState(),
        });
        if (seq !== liveSeq) return;
        state.diagnostics = res.diagnostics;
        editor.setDiagnostics(res.diagnostics);
        renderProblems();
        michi.refreshContext();
        syncEl.textContent = t("solve.synced");
      } catch (error) {
        syncEl.textContent = error.code === "rate_limited" ? t("solve.syncPaused") : t("solve.syncFailed");
      }
    }, 600);
  }

  // The teacher's live view mirrors the student's screen: view mode, tab, keyboard input, panels
  function screenState() {
    return {
      view: editor.getView(),
      tab: state.tab ?? "statement",
      stdin: stdinEl.value.slice(0, 2000),
      brief: body.dataset.brief,
      tutor: body.dataset.tutor,
      loose: editor.looseCount(),
    };
  }
  function syncScreen() {
    if (isStudent && canEdit && screenReady) onCodeChange(editor.getCode());
  }
  stdinEl.addEventListener("input", () => syncScreen());

  function renderProblems() {
    const list = state.diagnostics;
    if (!list.length) {
      render(problemsEl, "");
      return;
    }
    render(
      problemsEl,
      html`<ul class="diag-list">${list.map(
        (d) => html`<li class="diag diag--${d.severity}"><button type="button" class="diag__line" data-line="${d.line}">${t("solve.line", { line: d.line })}</button> ${describeDiagnostic(d)}</li>`,
      )}</ul>`,
    );
  }
  problemsEl.addEventListener("click", (event) => {
    const line = event.target.closest("[data-line]");
    if (line) editor.revealLine(Number(line.dataset.line));
  });

  // ── run / submit (centred overlay: compiling → success / fail / infinite loop) ──
  const overlay = createCompileOverlay();
  function setMascot(mood) {
    mascotEl.src = { compiling: MASCOT.compiling, success: MASCOT.success, fail: MASCOT.fail, loop: MASCOT.loop, normal: MASCOT.normal }[mood];
    mascotEl.dataset.mood = mood;
  }

  function setBusy(busy) {
    qsa("[data-run], [data-submit]", root).forEach((b) => {
      b.disabled = busy;
    });
  }

  // Interactive terminal: the program pauses when it needs keyboard input; what the student
  // types is sent and the (deterministic) program runs again up to the next pause
  let term = null;
  function renderTerminal(waiting) {
    outEl.innerHTML = escapeHtml(term.shown);
    if (!waiting) return;
    const input = document.createElement("input");
    input.className = "term__input";
    input.setAttribute("aria-label", t("solve.terminalInput"));
    input.spellcheck = false;
    outEl.append(input);
    input.focus();
    input.addEventListener("keydown", (event) => {
      if (event.key !== "Enter") return;
      event.preventDefault();
      term.typed.push(input.value);
      term.shown += `${input.value}\n`;
      run(true);
    });
  }

  async function run(continued = false) {
    if (editor.hasSyntaxError()) {
      statusEl.textContent = t("solve.fixSyntaxFirst");
      setMascot("fail");
      return;
    }
    setBusy(true);
    setMascot("compiling");
    statusEl.textContent = t("solve.compiling");
    if (!continued) {
      // optional predefined input (folded under the terminal) is typed first
      term = { typed: stdinEl.value ? stdinEl.value.replace(/\n$/, "").split("\n") : [], shown: "", seen: 0 };
      overlay.compiling(t("solve.compiling"));
      outEl.textContent = "";
    }
    try {
      const stdin = term.typed.map((v) => `${v}\n`).join("");
      const res = await runCode({ exercise: liveSlug, lang, code: editor.getCode(), stdin, interactive: true });
      state.diagnostics = res.compile.diagnostics;
      editor.setDiagnostics(res.compile.diagnostics);
      renderProblems();
      if (!res.compile.ok) {
        state.lastRun = null;
        statusEl.textContent = t("solve.compileFail");
        setMascot("fail");
        const first = res.compile.diagnostics.find((d) => d.severity === "error");
        overlay.result("fail", t("solve.compileFail"), first ? `${t("solve.line", { line: first.line })}: ${describeDiagnostic(first)}` : "");
        outEl.textContent = res.compile.diagnostics.filter((d) => d.severity === "error").map((d) => `${t("solve.line", { line: d.line })}: ${describeDiagnostic(d)}`).join("\n");
      } else {
        state.lastRun = res.run;
        const out = res.run.stdout ?? "";
        term.shown += out.slice(term.seen);
        term.seen = out.length;
        renderTerminal(res.run.waiting);
        if (res.run.waiting) {
          overlay.hide();
          setMascot("normal");
          statusEl.textContent = t("solve.waitingInput");
          setBusy(false);
          return;
        }
        if (!term.shown) outEl.textContent = t("solve.emptyOutput");
        if (res.run.error) {
          const loop = ["step_limit", "output_limit"].includes(res.run.error.code);
          setMascot(loop ? "loop" : "fail");
          statusEl.textContent = describeRuntime(res.run.error);
          overlay.result(loop ? "loop" : "fail", loop ? t("solve.overlayLoop") : t("solve.overlayRuntime"), describeRuntime(res.run.error));
          outEl.textContent += `\n\n⚠ ${t("solve.line", { line: res.run.error.line })}: ${describeRuntime(res.run.error)}`;
          if (res.run.error.line) editor.revealLine(res.run.error.line);
        } else {
          setMascot("success");
          statusEl.textContent = t("solve.ranOk", { ms: res.run.ms < 1 ? "<1" : Math.round(res.run.ms) });
          overlay.result("success", t("solve.overlayRan"), statusEl.textContent);
        }
      }
      if (isStudent) reportRun({ exercise: liveSlug, output: outEl.textContent.slice(0, 4000), ok: res.compile.ok && !res.run?.error });
    } catch (error) {
      setMascot("fail");
      statusEl.textContent = errorMessage(error);
      overlay.result("fail", t("solve.overlayRuntime"), errorMessage(error));
    } finally {
      setBusy(false);
      michi.refreshContext();
    }
  }

  async function submit() {
    if (editor.hasSyntaxError()) {
      statusEl.textContent = t("solve.fixSyntaxFirst");
      setMascot("fail");
      return;
    }
    setBusy(true);
    setMascot("compiling");
    statusEl.textContent = t("solve.grading");
    overlay.compiling(t("solve.grading"));
    try {
      const res = await submitCode(exercise.slug, editor.getCode());
      state.lastResult = res;
      state.diagnostics = res.compile.diagnostics;
      editor.setDiagnostics(res.compile.diagnostics);
      renderProblems();
      const loop = res.tests.some((x) => x.error && ["step_limit", "output_limit"].includes(x.error.code));
      setMascot(res.passed ? "success" : loop ? "loop" : "fail");
      statusEl.textContent = res.passed ? t("solve.submitPassed", { n: res.version }) : t("solve.submitFailed", { n: res.version, score: res.score });
      overlay.result(res.passed ? "success" : loop ? "loop" : "fail", res.passed ? t("solve.passed") : loop ? t("solve.overlayLoop") : t("solve.notPassed"), statusEl.textContent);
      res.unlocked?.forEach((key) => toast(t("achievements.unlocked", { name: t(`achievements.badge.${key}`) })));
      if (res.unlocked?.length) refreshUser();
      await showTab("results");
      toggle("brief", true);
    } catch (error) {
      setMascot("fail");
      statusEl.textContent = errorMessage(error);
      overlay.result("fail", t("solve.notPassed"), errorMessage(error));
    } finally {
      setBusy(false);
      michi.refreshContext();
    }
  }

  qs("[data-run]", root).addEventListener("click", () => run());
  // Step-by-step debugger (breakpoints, F5 / F10 / F11 / Shift+F11, variables, call stack)
  const debuggerPanel = createDebugger(qs(".dbg-host", root), {
    editor,
    getStdin: () => stdinEl.value,
    getExercise: () => liveSlug,
    getLang: () => lang,
    onState: (on) => root.classList.toggle("is-debugging", on),
  });
  qs("[data-debug]", root).addEventListener("click", () => (debuggerPanel.active() ? debuggerPanel.stop() : debuggerPanel.start()));
  qs("[data-submit]", root)?.addEventListener("click", submit);

  await showTab("statement");
  if (isStudent && canEdit) onCodeChange(editor.getCode());
  // Heartbeat: while the editor is open and visible, the teacher sees the student as "online"
  if (isStudent && canEdit) {
    setInterval(() => {
      if (!document.hidden) onCodeChange(editor.getCode());
    }, 15000);
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) onCodeChange(editor.getCode());
    });
    // Leaving the exercise (closing the tab, going back, another page): the teacher watching live
    // is told straight away and their view switches to the student's versions
    window.addEventListener("pagehide", () => {
      clearTimeout(liveTimer);
      liveSeq++;
      leaveLive({ exercise: liveSlug });
    });
    window.addEventListener("pageshow", (event) => {
      if (event.persisted) onCodeChange(editor.getCode());
    });
  }
}

/**
 * The console (input/output) under the editor can be resized by dragging the bar between them
 * (or with the arrow keys): moving it up makes the console bigger and the editor smaller.
 */
function enableConsoleResize(handle, editorEl, consoleEls) {
  const KEY = "kpc.console-h";
  const MIN_OUT = 70;
  const MIN_EDITOR = 220;
  const apply = (out) => {
    consoleEls.forEach((el) => {
      el.style.height = `${out}px`;
      el.style.maxHeight = "none";
    });
  };
  const saved = Number(local.get(KEY));
  if (saved) apply(saved);
  let drag = null;
  const outHeight = () => consoleEls[1].getBoundingClientRect().height;
  function resize(dy) {
    // Limits both ways: the console never gets smaller than MIN_OUT (bottom stop) nor bigger
    // than 70 % of the window (top stop); the editor never gets smaller than MIN_EDITOR.
    const maxOut = Math.max(MIN_OUT, window.innerHeight * 0.7);
    const maxEditor = drag.editor + Math.max(0, drag.out - MIN_OUT);
    const minEditor = Math.max(MIN_EDITOR, drag.editor - Math.max(0, maxOut - drag.out));
    const editorH = Math.min(maxEditor, Math.max(Math.min(minEditor, drag.editor), drag.editor + dy));
    const out = drag.out - (editorH - drag.editor);
    editorEl.style.height = `${editorH}px`;
    apply(out);
    local.set(KEY, Math.round(out));
  }
  handle.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    drag = { y: event.clientY, editor: editorEl.getBoundingClientRect().height, out: outHeight() };
    handle.setPointerCapture?.(event.pointerId);
    document.body.classList.add("is-resizing");
  });
  handle.addEventListener("pointermove", (event) => drag && resize(event.clientY - drag.y));
  const end = () => {
    drag = null;
    document.body.classList.remove("is-resizing");
  };
  handle.addEventListener("pointerup", end);
  handle.addEventListener("pointercancel", end);
  handle.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
    event.preventDefault();
    drag = { y: 0, editor: editorEl.getBoundingClientRect().height, out: outHeight() };
    resize(event.key === "ArrowUp" ? -30 : 30);
    drag = null;
  });
}