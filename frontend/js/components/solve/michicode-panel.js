/**
 * Layer 2: MichiCode inside the solve page. Independent from the landing FAQ assistant.
 *  - Contextual help (on/off, saved in the profile): explains the selected block and the
 *    current error automatically, without spending questions.
 *  - Quick actions: explain this block · explain the error · give me a hint (1→3) · review.
 *  - Free questions about concepts. The whole conversation is visible to the teacher.
 */
import { MASCOT } from "../../config/constants.js";
import { t } from "../../i18n/index.js";
import { errorMessage } from "../../services/auth.service.js";
import { ask, explainError, explainSelection, tutorHistory } from "../../services/code-tutor.service.js";
import { fromHtml, html, qs, render } from "../../utils/dom.js";
import { icon } from "../icons.js";
import { richText } from "../workspace/code-tutor.js";
import { showAngry } from "./compile-overlay.js";

const Message = (m) =>
  m.role === "student"
    ? html`<div class="tutor-msg tutor-msg--user"><div class="tutor-msg__bubble">${richText(m.text)}</div></div>`
    : html`<div class="tutor-msg tutor-msg--bot">
        <img src="${m.mode === "hint" ? MASCOT.face.thinking : MASCOT.face.normal}" alt="" width="30" height="30">
        <div class="tutor-msg__bubble">${m.mode === "hint" ? html`<span class="badge badge--info tutor-msg__flag">${icon("lightbulb")} ${t("michi.hintBadge")}</span>` : ""}${richText(m.text)}</div>
      </div>`;

export function mountMichiPanel(container, { context, enabled = true, getState, getSelection, getCode, onToggleContext, readonly = false }) {
  let contextual = enabled;
  let busy = false;
  let messages = [];

  render(
    container,
    html`<section class="michi" aria-label="${t("michi.title")}">
      <header class="michi__header">
        <img src="${MASCOT.face.normal}" alt="" width="40" height="40">
        <div class="michi__title"><strong>${t("michi.title")} <span class="chat-bubble chat-bubble--inline">${t("faq.bubbleShort")}</span></strong><span>${t("michi.subtitle")}</span></div>
        <button type="button" class="btn btn--ghost btn--icon btn--sm" data-michi-close aria-label="${t("michi.collapse")}" title="${t("michi.collapse")}">${icon("chevronRight")}</button>
      </header>
      <label class="switch switch--compact michi__switch">
        <span class="switch__text"><strong>${t("michi.contextual")}</strong><span>${t("michi.contextualText")}</span></span>
        <input type="checkbox" role="switch" data-michi-context ${contextual ? "checked" : ""}>
      </label>
      <div class="michi__context" aria-live="polite"></div>
      <div class="tutor__messages michi__messages" role="log" aria-live="polite"></div>
      ${readonly
        ? ""
        : html`<div class="michi__actions" aria-label="${t("michi.suggestions")}">
            <button type="button" class="chip" data-michi="block">${icon("blocks")} ${t("michi.actions.block")}</button>
            <button type="button" class="chip" data-michi="error">${icon("bug")} ${t("michi.actions.error")}</button>
            <button type="button" class="chip" data-michi="hint">${icon("lightbulb")} ${t("michi.actions.hint")}</button>
            <button type="button" class="chip" data-michi="review">${icon("eye")} ${t("michi.actions.review")}</button>
          </div>
          <form class="tutor__form" autocomplete="off">
            <label class="sr-only" for="michi-input">${t("michi.inputLabel")}</label>
            <textarea id="michi-input" class="field__input" rows="2" maxlength="1000" placeholder="${t("michi.placeholder")}"></textarea>
            <button type="submit" class="send-btn" aria-label="${t("tutor.send")}">${icon("send")}</button>
          </form>
          <p class="tutor__note">${t("michi.note")}</p>`}
    </section>`,
  );

  const contextEl = qs(".michi__context", container);
  const messagesEl = qs(".michi__messages", container);
  const form = qs("form", container);
  const input = qs("textarea", container);

  function renderMessages() {
    if (!messages.length) {
      render(messagesEl, html`<div class="tutor__empty"><img src="${MASCOT.thinking}" alt="" width="110" height="125" loading="lazy"><p class="small muted">${t("michi.empty")}</p></div>`);
    } else {
      render(messagesEl, html`${messages.map(Message)}`);
    }
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  function renderContext() {
    contextEl.hidden = !contextual;
    if (!contextual) return;
    const state = getState();
    const selection = getSelection();
    const firstError = state.diagnostics?.find((d) => d.severity === "error");
    const runtime = state.lastRun?.error;
    const parts = [];
    if (firstError) parts.push(html`<div class="michi-card michi-card--error"><strong>${icon("bug")} ${t("michi.cardError")}</strong>${richText(explainError(firstError))}</div>`);
    else if (runtime) parts.push(html`<div class="michi-card michi-card--error"><strong>${icon("bug")} ${t("michi.cardRuntime")}</strong>${richText(explainError(runtime, { runtime: true }))}</div>`);
    if (selection) parts.push(html`<div class="michi-card"><strong>${icon("blocks")} ${t("michi.cardBlock")}</strong>${richText(explainSelection(selection))}</div>`);
    if (!parts.length) parts.push(html`<p class="small muted michi__idle">${t("michi.idle")}</p>`);
    render(contextEl, html`${parts}`);
  }

  async function send(mode, text) {
    if (busy || readonly) return;
    const label = text || t(`michi.asks.${mode}`);
    busy = true;
    messages.push({ role: "student", mode, text: label });
    renderMessages();
    const typing = fromHtml(html`<div class="tutor-msg tutor-msg--bot"><img src="${MASCOT.face.thinking}" alt="" width="30" height="30"><div class="tutor-msg__bubble"><span class="chat-typing"><span></span><span></span><span></span></span></div></div>`);
    messagesEl.append(typing);
    messagesEl.scrollTop = messagesEl.scrollHeight;
    try {
      const reply = await ask({ message: label, mode, context, selection: getSelection(), state: getState(), code: getCode() });
      messages.push({ role: "tutor", mode: reply.blocked ? "error" : mode, text: reply.text });
      if (reply.blocked) showAngry(t("michi.angryTitle"), reply.text);
    } catch (error) {
      messages.push({ role: "tutor", mode: "error", text: errorMessage(error) });
    } finally {
      busy = false;
      renderMessages();
    }
  }

  container.addEventListener("click", (event) => {
    const action = event.target.closest("[data-michi]");
    if (action) send(action.dataset.michi);
  });
  qs("[data-michi-context]", container).addEventListener("change", (event) => {
    contextual = event.target.checked;
    renderContext();
    onToggleContext?.(contextual);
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
    setMessages(list) {
      messages = list.map((m) => ({ role: m.role, mode: m.mode, text: m.text }));
      renderMessages();
    },
    ask: (mode) => send(mode),
    focus: () => input?.focus(),
  };
}
