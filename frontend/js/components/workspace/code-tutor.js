/**
 * Layer 2: MichiCode programming tutor panel (right column of the classroom workspace).
 * Different from the landing FAQ assistant: modes (explain / hint / review). In the classroom
 * it answers concept questions from the editor knowledge base; progressive hints and code
 * review live inside each exercise (solve page), where MichiCode sees the student's code.
 */
import { MASCOT } from "../../config/constants.js";
import { t } from "../../i18n/index.js";
import { ask, clearConversation, loadConversation, saveConversation, TUTOR_MODES } from "../../services/code-tutor.service.js";
import { askClassAssistant, phrase } from "../../services/teacher-assistant.service.js";
import { showAngry } from "../solve/compile-overlay.js";
import { escapeHtml, fromHtml, html, qs, raw, render } from "../../utils/dom.js";
import { icon } from "../icons.js";

/** Minimal, safe markdown: ```code fences``` and `inline code` (everything else escaped). */
export function richText(text) {
  const parts = String(text).split(/```/);
  return raw(
    parts
      .map((part, i) => {
        if (i % 2 === 1) return `<pre class="tutor-code"><code>${escapeHtml(part.replace(/^\w*\n/, "").trim())}</code></pre>`;
        return escapeHtml(part)
          .split(/\n{2,}/)
          .map((p) => `<p>${p.replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\n/g, "<br>")}</p>`)
          .join("");
      })
      .join(""),
  );
}

const Message = (m) =>
  m.from === "user"
    ? html`<div class="tutor-msg tutor-msg--user"><div class="tutor-msg__bubble">${richText(m.text)}</div></div>`
    : html`<div class="tutor-msg tutor-msg--bot">
        <img src="${MASCOT.face.normal}" alt="" width="30" height="30">
        <div class="tutor-msg__bubble">
          ${richText(m.text)}
        </div>
      </div>`;

/**
 * Students: MichiCode helps them understand concepts (never solves anything; asking for the
 * solution shows an angry MichiCode and files an incident). Teachers: a different assistant that
 * answers questions about what the class has done, from real data.
 */
export function mountCodeTutor(container, { course, isTeacher = false, onOpenRequest }) {
  const convKey = isTeacher ? `${course.id}.teacher` : course.id;
  const k = (key) => (isTeacher ? `teacherBot.${key}` : `tutor.${key}`);
  let messages = loadConversation(convKey);
  let mode = "hint";
  let context = null;
  let busy = false;

  render(
    container,
    html`
    <button type="button" class="ws-tutor__rail" data-ws-toggle="tutor" data-tour="tutor-toggle" aria-controls="ws-tutor-panel" aria-expanded="false" aria-label="${t("tutor.open")}" title="${t("tutor.open")}">
      <img src="${MASCOT.face.thinking}" alt="" width="40" height="40">
      <span class="chat-bubble chat-bubble--rail">${t("faq.bubbleShort")}</span>
      <span class="ws-tutor__rail-label">${t(k("railLabel"))}</span>
      ${icon("code")}
    </button>
    <section class="ws-tutor__panel ${isTeacher ? "ws-tutor__panel--teacher" : ""}" id="ws-tutor-panel" aria-label="${t("tutor.title")}">
      <header class="tutor__header">
        <img src="${MASCOT.face.normal}" alt="" width="38" height="38">
        <div class="tutor__title"><strong>${t(k("title"))}</strong><span>${t(k("subtitle"))}</span></div>
        <button type="button" class="btn btn--ghost btn--icon btn--sm" data-tutor-clear aria-label="${t("tutor.clear")}" title="${t("tutor.clear")}">${icon("trash")}</button>
        <button type="button" class="btn btn--ghost btn--icon btn--sm" data-ws-toggle="tutor" aria-label="${t("tutor.collapse")}" title="${t("tutor.collapse")}">${icon("chevronRight")}</button>
      </header>
      <div class="tutor__status is-online">
        <span class="tutor__dot"></span>${t(k("classroomStatus"))}
      </div>
      <div class="tutor__modes" ${isTeacher ? "hidden" : ""} role="radiogroup" aria-label="${t("tutor.modeLabel")}">
        ${TUTOR_MODES.map((m) => html`<button type="button" role="radio" class="tutor__mode" data-mode="${m}" aria-checked="${String(m === mode)}">${t(`tutor.modes.${m}`)}</button>`)}
      </div>
      <div class="tutor__context" hidden></div>
      <div class="tutor__messages" role="log" aria-live="polite"></div>
      <div class="tutor__prompts"></div>
      <form class="tutor__form" autocomplete="off">
        <label class="sr-only" for="tutor-input">${t("tutor.inputLabel")}</label>
        <textarea id="tutor-input" class="field__input" rows="2" maxlength="1200" placeholder="${t(isTeacher ? "teacherBot.placeholder" : "tutor.placeholder.input")}"></textarea>
        <button type="submit" class="send-btn" aria-label="${t("tutor.send")}">${icon("send")}</button>
      </form>
      <p class="tutor__note">${t(k("note"))}</p>
    </section>`,
  );

  const messagesEl = qs(".tutor__messages", container);
  const promptsEl = qs(".tutor__prompts", container);
  const contextEl = qs(".tutor__context", container);
  const form = qs(".tutor__form", container);
  const input = qs("textarea", form);

  function renderMessages() {
    if (!messages.length) {
      render(
        messagesEl,
        html`<div class="tutor__empty">
          <img src="${MASCOT.thinking}" alt="" width="120" height="136" loading="lazy">
          <p><strong>${t(k("emptyTitle"))}</strong></p>
          <p class="small muted">${t(k("emptyText"))}</p>
        </div>`,
      );
    } else {
      render(messagesEl, html`${messages.map(Message)}`);
    }
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  function renderPrompts() {
    const prompts = (isTeacher ? t("teacherBot.prompts") : t(`tutor.prompts.${mode}`)).split("|");
    render(promptsEl, html`${prompts.map((p) => html`<button type="button" class="chip">${p}</button>`)}`);
  }

  function renderContext() {
    contextEl.hidden = !context;
    if (context) {
      render(
        contextEl,
        html`${icon("blocks")}<span>${t("tutor.contextLabel")} <strong>${context.title}</strong></span>
        <button type="button" class="btn btn--ghost btn--icon btn--sm" data-context-clear aria-label="${t("tutor.contextClear")}">${icon("close")}</button>`,
      );
    }
  }

  async function send(text) {
    const message = text.trim();
    if (!message || busy) return;
    busy = true;
    messages.push({ from: "user", text: message });
    renderMessages();
    const typing = fromHtml(html`<div class="tutor-msg tutor-msg--bot" aria-label="${t("tutor.typing")}">
      <img src="${MASCOT.face.thinking}" alt="" width="30" height="30">
      <div class="tutor-msg__bubble"><span class="chat-typing"><span></span><span></span><span></span></span></div>
    </div>`);
    messagesEl.append(typing);
    messagesEl.scrollTop = messagesEl.scrollHeight;

    let reply;
    try {
      reply = isTeacher
        ? { text: phrase(await askClassAssistant(course.id, message)) }
        : await ask({ message, mode, context: { ...context, course: course.id, isStudent: true } });
    } catch {
      reply = { text: t("faq.rateLimited") };
    }
    messages.push({ from: "bot", text: reply.text });
    saveConversation(convKey, messages);
    if (reply.blocked) showAngry(t("michi.angryTitle"), reply.text);
    busy = false;
    renderMessages();
  }

  container.addEventListener("click", (event) => {
    const modeBtn = event.target.closest("[data-mode]");
    if (modeBtn) {
      mode = modeBtn.dataset.mode;
      container.querySelectorAll("[data-mode]").forEach((b) => b.setAttribute("aria-checked", String(b === modeBtn)));
      renderPrompts();
      input.placeholder = t(`tutor.placeholder.input_${mode}`);
    }
    const chip = event.target.closest(".tutor__prompts .chip");
    if (chip) send(chip.textContent);
    if (event.target.closest("[data-tutor-clear]")) {
      messages = [];
      clearConversation(convKey);
      renderMessages();
      input.focus();
    }
    if (event.target.closest("[data-context-clear]")) {
      context = null;
      renderContext();
    }
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    send(input.value);
    input.value = "";
  });
  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      form.requestSubmit();
    }
  });

  renderMessages();
  renderPrompts();
  renderContext();

  return {
    /** Opens the panel with an exercise as context (from practice / assignments). */
    focusWith(newContext) {
      context = newContext;
      renderContext();
      onOpenRequest?.();
      setTimeout(() => input.focus(), 330);
    },
    focusInput: () => input.focus(),
  };
}
