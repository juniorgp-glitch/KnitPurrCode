/**
 * Layer 2: MichiCode inside the solve page. Independent from the landing FAQ assistant.
 *  - Contextual help (on/off with the light-bulb button in the editor's top bar, saved in the
 *    profile): explains the selected block and the current error automatically, as a small card.
 *  - Quick actions: explain this block · explain the error · give me a hint (1→3) · review.
 *  - Free questions about concepts. The whole conversation is visible to the teacher.
 */
import { MASCOT } from "../../config/constants.js";
import { t } from "../../i18n/index.js";
import { errorMessage } from "../../services/auth.service.js";
import { ask, explainError, explainSelection, tutorHistory } from "../../services/code-tutor.service.js";
import { fromHtml, html, qs, qsa, render } from "../../utils/dom.js";
import { icon } from "../icons.js";
import { richText } from "../workspace/code-tutor.js";
import { showAngry } from "./compile-overlay.js";

const Message = (m) =>
  m.role === "student"
    ? html`<div class="tutor-msg tutor-msg--user"><div class="tutor-msg__bubble"><span class="sr-only">${t("michi.you")}: </span>${richText(m.text)}</div></div>`
    : html`<div class="tutor-msg tutor-msg--bot">
        <img src="${m.mode === "hint" ? MASCOT.face.thinking : MASCOT.face.normal}" alt="" width="30" height="30">
        <div class="tutor-msg__bubble"><span class="sr-only">${t("michi.title")}: </span>${m.mode === "hint" ? html`<span class="badge badge--info tutor-msg__flag">${icon("lightbulb")} ${t("michi.hintBadge")}</span>` : ""}${richText(m.text)}</div>
      </div>`;

export function mountMichiPanel(container, { context, enabled = true, getState, getSelection, getCode, onToggleContext, readonly = false }) {
  let contextual = enabled;
  let busy = false;
  let messages = [];
  const inputId = `michi-input-${Math.random().toString(36).slice(2, 8)}`;

  render(
    container,
    html`<section class="michi" aria-label="${t("michi.title")}">
      <header class="michi__header">
        <img src="${MASCOT.face.normal}" alt="" width="34" height="34">
        <div class="michi__title"><strong>${t("michi.title")}</strong><span>${t("michi.subtitle")}</span></div>
        <span class="michi__badge">${t("faq.bubbleShort")}</span>
        <button type="button" class="btn btn--ghost btn--icon btn--sm" data-michi-close aria-label="${t("michi.collapse")}" title="${t("michi.collapse")}">${icon("chevronRight")}</button>
      </header>
      <div class="michi__context" aria-live="polite" hidden></div>
      <div class="tutor__messages michi__messages" role="log" aria-live="polite" aria-label="${t("michi.title")}"></div>
      ${readonly
        ? ""
        : html`<div class="michi__actions" role="group" aria-label="${t("michi.suggestions")}">
            <button type="button" class="chip" data-michi="block">${icon("blocks")} ${t("michi.actions.block")}</button>
            <button type="button" class="chip" data-michi="error">${icon("bug")} ${t("michi.actions.error")}</button>
            <button type="button" class="chip" data-michi="hint">${icon("lightbulb")} ${t("michi.actions.hint")}</button>
            <button type="button" class="chip" data-michi="review">${icon("eye")} ${t("michi.actions.review")}</button>
          </div>
          <form class="tutor__form" autocomplete="off">
            <label class="sr-only" for="${inputId}">${t("michi.inputLabel")}</label>
            <textarea id="${inputId}" class="field__input" rows="2" maxlength="1000" placeholder="${t("michi.placeholder")}"></textarea>
            <button type="submit" class="send-btn" aria-label="${t("tutor.send")}">${icon("send")}</button>
          </form>
          <p class="tutor__note" title="${t("michi.note")}">${t("michi.note")}</p>`}
    </section>`,
  );

  const contextEl = qs(".michi__context", container);
  const messagesEl = qs(".michi__messages", container);
  const form = qs("form", container);
  const input = qs("textarea", container);

  function renderMessages() {
    if (!messages.length) {
      render(messagesEl, html`<div class="michi__empty"><img src="${MASCOT.face.thinking}" alt="" width="56" height="56" loading="lazy"><p class="small muted">${t("michi.empty")}</p></div>`);
    } else {
      render(messagesEl, html`${messages.map(Message)}`);
    }
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  function renderContext() {
    if (!contextual) {
      contextEl.hidden = true;
      return;
    }
    const state = getState();
    const selection = getSelection();
    const firstError = state.diagnostics?.find((d) => d.severity === "error");
    const runtime = state.lastRun?.error;
    const parts = [];
    if (firstError) parts.push(html`<div class="michi-card michi-card--error"><strong>${icon("bug")} ${t("michi.cardError")}</strong>${richText(explainError(firstError))}</div>`);
    else if (runtime) parts.push(html`<div class="michi-card michi-card--error"><strong>${icon("bug")} ${t("michi.cardRuntime")}</strong>${richText(explainError(runtime, { runtime: true }))}</div>`);
    if (selection) parts.push(html`<div class="michi-card"><strong>${icon("blocks")} ${t("michi.cardBlock")}</strong>${richText(explainSelection(selection))}</div>`);
    // Only when there is something to explain (no permanent idle text taking space)
    contextEl.hidden = !parts.length;
    render(contextEl, html`${parts.slice(0, 1)}`);
  }

  async function send(mode, text) {
    if (busy || readonly) return;
    const label = text || t(`michi.asks.${mode}`);
    busy = true;
    messages.push({ role: "student", mode, text: label });
    renderMessages();
    const typing = fromHtml(html`<div class="tutor-msg tutor-msg--bot"><img src="${MASCOT.face.thinking}" alt="" width="30" height="30"><div class="tutor-msg__bubble"><span class="chat-typing" role="status"><span class="sr-only">${t("michi.thinking")}</span><span></span><span></span><span></span></span></div></div>`);
    messagesEl.append(typing);
    messagesEl.setAttribute("aria-busy", "true");
    qsa("[data-michi], .send-btn", container).forEach((b) => b.setAttribute("aria-disabled", "true"));
    messagesEl.scrollTop = messagesEl.scrollHeight;
    try {
      const reply = await ask({ message: label, mode, context, selection: getSelection(), state: getState(), code: getCode() });
      messages.push({ role: "tutor", mode: reply.blocked ? "error" : mode, text: reply.text });
      if (reply.blocked) showAngry(t("michi.angryTitle"), reply.text);
    } catch (error) {
      messages.push({ role: "tutor", mode: "error", text: errorMessage(error) });
    } finally {
      busy = false;
      messagesEl.removeAttribute("aria-busy");
      qsa("[data-michi], .send-btn", container).forEach((b) => b.removeAttribute("aria-disabled"));
      renderMessages();
    }
  }

  container.addEventListener("click", (event) => {
    const action = event.target.closest("[data-michi]");
    if (action) send(action.dataset.michi);
  });
  form?.addEventListener("submit", (event) => {
    event.preventDefault();
    const text = input.value.trim();
    if (!text) return;
    input.value = "";
    send("explain", text);
  });
  input?.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      form.requestSubmit();
    }
  });

  renderMessages();
  renderContext();
  if (context?.exercise && !readonly) {
    tutorHistory(context.exercise)
      .then((list) => {
        messages = list.map((m) => ({ role: m.role, mode: m.mode, text: m.text }));
        renderMessages();
      })
      .catch(() => {});
  }

  return {
    refreshContext: renderContext,
    /** Contextual help on / off (button in the editor's top bar) */
    setContextual(value) {
      contextual = value;
      renderContext();
      onToggleContext?.(value);
    },
    isContextual: () => contextual,
    setMessages(list) {
      messages = list.map((m) => ({ role: m.role, mode: m.mode, text: m.text }));
      renderMessages();
    },
    ask: (mode) => send(mode),
    focus: () => input?.focus(),
  };
}
