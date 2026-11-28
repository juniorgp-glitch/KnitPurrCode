/** Layer 2: floating MichiCode FAQ chat (bottom-right, always reachable). */
import { MASCOT, STORAGE_KEYS } from "../config/constants.js";
import { answer, welcomeMessage } from "../services/chatbot.service.js";
import { getSettings } from "../services/settings.service.js";
import { fromHtml, html, qs, render } from "../utils/dom.js";
import { emit, EVENTS, on } from "../utils/events.js";
import { session } from "../utils/storage.js";
import { icon } from "./icons.js";

const MOOD_FACE = { normal: MASCOT.face.normal, thinking: MASCOT.face.thinking, sad: MASCOT.face.sad, angry: MASCOT.face.angry };

function BotMessage(msg) {
  return html`
    <div class="chat-msg chat-msg--bot">
      <img src="${MOOD_FACE[msg.mood] ?? MASCOT.face.normal}" alt="" width="32" height="32">
      <div class="chat-msg__bubble">
        ${msg.text.map((t) => html`<p>${t}</p>`)}
        ${msg.list?.length ? html`<ul>${msg.list.map((li) => html`<li>${li}</li>`)}</ul>` : ""}
        ${msg.after?.map((t) => html`<p>${t}</p>`) ?? ""}
        ${msg.actions?.length
          ? html`<div class="chat-msg__actions">${msg.actions.map(
              (a, i) => html`<button type="button" class="btn btn--sm btn--outline" data-chat-action="${i}">${a.label}</button>`,
            )}</div>`
          : ""}
      </div>
    </div>`;
}

function UserMessage(text) {
  return html`<div class="chat-msg chat-msg--user"><div class="chat-msg__bubble">${text}</div></div>`;
}

export function mountChatbot() {
  const root = fromHtml(html`
    <div class="chatbot">
      <div class="chatbot__panel" id="chatbot-panel" role="dialog" aria-label="Chat con MichiCode" hidden>
        <div class="chatbot__header">
          <img src="${MASCOT.face.normal}" alt="" width="40" height="40" data-face>
          <div class="chatbot__title"><strong>MichiCode</strong><span>Asistente de preguntas frecuentes</span></div>
          <button type="button" class="btn btn--ghost btn--icon btn--sm" data-chat-reset aria-label="Reiniciar conversación" title="Reiniciar conversación">${icon("refresh")}</button>
          <button type="button" class="btn btn--ghost btn--icon btn--sm" data-chat-close aria-label="Cerrar chat">${icon("close")}</button>
        </div>
        <div class="chatbot__messages" role="log" aria-live="polite" aria-relevant="additions"></div>
        <div class="chatbot__suggestions" aria-label="Preguntas sugeridas"></div>
        <form class="chatbot__form" autocomplete="off">
          <label class="sr-only" for="chatbot-input">Escribe tu pregunta</label>
          <input id="chatbot-input" class="field__input" name="q" maxlength="300" placeholder="Escribe tu duda…">
          <button type="submit" class="btn btn--primary btn--icon" aria-label="Enviar">${icon("send")}</button>
        </form>
        <p class="chatbot__disclaimer">Respuestas automáticas de preguntas frecuentes. Todavía no es una IA.</p>
      </div>
      <button type="button" class="chatbot__launcher" data-tour="chatbot" aria-expanded="false" aria-controls="chatbot-panel" aria-label="Abrir el chat de ayuda de MichiCode">
        <img src="${MASCOT.face.normal}" alt="" width="64" height="64">
        <span class="chatbot__launcher-badge" hidden></span>
      </button>
    </div>`);
  document.body.append(root);

  const panel = qs(".chatbot__panel", root);
  const launcher = qs(".chatbot__launcher", root);
  const badge = qs(".chatbot__launcher-badge", root);
  const messagesEl = qs(".chatbot__messages", root);
  const suggestionsEl = qs(".chatbot__suggestions", root);
  const form = qs(".chatbot__form", root);
  const input = qs("input", form);
  const face = qs("[data-face]", root);

  /** history: [{ from: "bot", msg } | { from: "user", text }] */
  let history = session.get(STORAGE_KEYS.chat, []);
  let busy = false;

  const persist = () => session.set(STORAGE_KEYS.chat, history.slice(-40));
  const lastBot = () => [...history].reverse().find((h) => h.from === "bot")?.msg;

  function renderSuggestions(list = []) {
    render(suggestionsEl, html`${list.map((s) => html`<button type="button" class="chip">${s}</button>`)}`);
    suggestionsEl.hidden = !list.length;
  }

  function appendEntry(entry) {
    const node = fromHtml(entry.from === "bot" ? BotMessage(entry.msg) : UserMessage(entry.text));
    if (entry.from === "bot") node.dataset.entry = String(history.indexOf(entry));
    messagesEl.append(node);
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  function renderAll() {
    messagesEl.replaceChildren();
    history.forEach(appendEntry);
    const bot = lastBot();
    renderSuggestions(bot?.suggestions ?? []);
    face.src = MOOD_FACE[bot?.mood] ?? MASCOT.face.normal;
  }

  function pushBot(msg) {
    const entry = { from: "bot", msg };
    history.push(entry);
    persist();
    appendEntry(entry);
    renderSuggestions(msg.suggestions);
    face.src = MOOD_FACE[msg.mood] ?? MASCOT.face.normal;
    // Suggestions change the panel height: scroll to the start of the new answer afterwards
    requestAnimationFrame(() => {
      const last = messagesEl.lastElementChild;
      messagesEl.scrollTop = last ? last.offsetTop - messagesEl.offsetTop - 8 : messagesEl.scrollHeight;
    });
  }

  function ask(text) {
    const question = text.trim();
    if (!question || busy) return;
    busy = true;
    const entry = { from: "user", text: question };
    history.push(entry);
    persist();
    appendEntry(entry);
    renderSuggestions([]);

    face.src = MASCOT.face.thinking;
    const typing = fromHtml(html`<div class="chat-msg chat-msg--bot" aria-label="MichiCode está escribiendo">
      <img src="${MASCOT.face.thinking}" alt="" width="32" height="32">
      <div class="chat-msg__bubble"><span class="chat-typing"><span></span><span></span><span></span></span></div>
    </div>`);
    messagesEl.append(typing);
    messagesEl.scrollTop = messagesEl.scrollHeight;

    setTimeout(() => {
      typing.remove();
      pushBot(answer(question));
      busy = false;
    }, 450 + Math.min(question.length * 12, 600));
  }

  function setOpen(open) {
    panel.hidden = !open;
    launcher.setAttribute("aria-expanded", String(open));
    launcher.setAttribute("aria-label", open ? "Cerrar el chat de ayuda" : "Abrir el chat de ayuda de MichiCode");
    if (open) {
      badge.hidden = true;
      if (!history.length) pushBot(welcomeMessage());
      else renderAll();
      setTimeout(() => input.focus(), 50);
    }
  }

  launcher.addEventListener("click", () => setOpen(panel.hidden));
  qs("[data-chat-close]", root).addEventListener("click", () => {
    setOpen(false);
    launcher.focus();
  });
  qs("[data-chat-reset]", root).addEventListener("click", () => {
    history = [];
    persist();
    messagesEl.replaceChildren();
    pushBot(welcomeMessage());
    input.focus();
  });

  document.addEventListener("keydown", (event) => {
    // Esc closes the chat unless a modal or the tutorial is on top (they handle Esc themselves)
    if (event.key !== "Escape" || panel.hidden || document.querySelector(".modal, .tour")) return;
    setOpen(false);
    launcher.focus();
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    ask(input.value);
    input.value = "";
  });

  suggestionsEl.addEventListener("click", (event) => {
    const chip = event.target.closest(".chip");
    if (chip) ask(chip.textContent);
  });

  messagesEl.addEventListener("click", (event) => {
    const button = event.target.closest("[data-chat-action]");
    if (!button) return;
    const entry = history[Number(button.closest("[data-entry]")?.dataset.entry)];
    const action = entry?.msg.actions?.[Number(button.dataset.chatAction)];
    if (!action) return;
    if (action.type === "link") location.assign(action.href);
    if (action.type === "tutorial") {
      setOpen(false);
      emit(EVENTS.tutorialStart, { page: document.body.dataset.page });
    }
  });

  on(EVENTS.chatOpen, () => setOpen(true));

  // A gentle dot on the launcher for first-time visitors (can be disabled in settings)
  if (!history.length && getSettings().chatbotGreeting) badge.hidden = false;
}
