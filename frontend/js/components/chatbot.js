/** Layer 2: floating MichiCode FAQ chat (public pages + dashboard), bottom-right. */
import { MASCOT, STORAGE_KEYS } from "../config/constants.js";
import { getLocale, t } from "../i18n/index.js";
import { allowQuestion, answer, rateLimitedMessage, welcomeMessage } from "../services/chatbot.service.js";
import { getSettings } from "../services/settings.service.js";
import { fromHtml, html, qs, render } from "../utils/dom.js";
import { emit, EVENTS, on } from "../utils/events.js";
import { session } from "../utils/storage.js";
import { icon } from "./icons.js";

const MOOD_FACE = { normal: MASCOT.face.normal, thinking: MASCOT.face.thinking, sad: MASCOT.face.sad, angry: MASCOT.face.angry };

function BotMessage(msg, index) {
  return html`
    <div class="chat-msg chat-msg--bot" data-entry="${index}">
      <img src="${MOOD_FACE[msg.mood] ?? MASCOT.face.normal}" alt="" width="32" height="32">
      <div class="chat-msg__bubble">
        ${msg.text.map((p) => html`<p>${p}</p>`)}
        ${msg.list?.length ? html`<ul>${msg.list.map((li) => html`<li>${li}</li>`)}</ul>` : ""}
        ${msg.after?.map((p) => html`<p>${p}</p>`) ?? ""}
        ${msg.actions?.length
          ? html`<div class="chat-msg__actions">${msg.actions.map((a, i) => html`<button type="button" class="btn btn--sm btn--outline" data-chat-action="${i}">${t(`faq.actions.${a.label}`)}</button>`)}</div>`
          : ""}
      </div>
    </div>`;
}

const UserMessage = (text) => html`<div class="chat-msg chat-msg--user"><div class="chat-msg__bubble">${text}</div></div>`;

export function mountChatbot() {
  const root = fromHtml(html`
    <div class="chatbot">
      <div class="chatbot__panel" id="chatbot-panel" role="dialog" aria-label="${t("faq.title")}" hidden>
        <div class="chatbot__header">
          <img src="${MASCOT.face.normal}" alt="" width="40" height="40" data-face>
          <div class="chatbot__title"><strong>MichiCode</strong><span>${t("faq.subtitle")}</span></div>
          <button type="button" class="btn btn--ghost btn--icon btn--sm" data-chat-reset aria-label="${t("faq.reset")}" title="${t("faq.reset")}">${icon("refresh")}</button>
          <button type="button" class="btn btn--ghost btn--icon btn--sm" data-chat-close aria-label="${t("faq.close")}">${icon("close")}</button>
        </div>
        <div class="chatbot__messages" role="log" aria-live="polite" aria-relevant="additions"></div>
        <div class="chatbot__suggestions" aria-label="${t("faq.suggestions")}"></div>
        <form class="chatbot__form" autocomplete="off">
          <label class="sr-only" for="chatbot-input">${t("faq.inputLabel")}</label>
          <input id="chatbot-input" class="field__input" name="q" maxlength="300" placeholder="${t("faq.placeholder")}">
          <button type="submit" class="send-btn" aria-label="${t("faq.send")}">${icon("send")}</button>
        </form>
        <p class="chatbot__disclaimer">${t("faq.disclaimer")}</p>
      </div>
      <button type="button" class="chatbot__launcher" data-tour="chatbot" aria-expanded="false" aria-controls="chatbot-panel" aria-label="${t("faq.open")}">
        <img src="${MASCOT.face.normal}" alt="" width="64" height="64">
        <span class="chatbot__launcher-badge" hidden></span>
      </button>
      <span class="chat-bubble chatbot__bubble" aria-hidden="true">${icon("chat")} ${t("faq.bubble")}</span>
    </div>`);
  document.body.append(root);

  const panel = qs(".chatbot__panel", root);
  const launcher = qs(".chatbot__launcher", root);
  const badge = qs(".chatbot__launcher-badge", root);
  const messagesEl = qs(".chatbot__messages", root);
  const chipsEl = qs(".chatbot__suggestions", root);
  const form = qs(".chatbot__form", root);
  const input = qs("input", form);
  const face = qs("[data-face]", root);

  // Conversation is stored per language so a language switch starts cleanly
  const storeKey = `${STORAGE_KEYS.chat}.${getLocale()}`;
  let history = session.get(storeKey, []);
  let busy = false;

  const persist = () => session.set(storeKey, history.slice(-40));
  const lastBot = () => [...history].reverse().find((h) => h.from === "bot")?.msg;

  function renderChips(chips = []) {
    render(chipsEl, html`${chips.map((c) => html`<button type="button" class="chip" data-intent="${c.id}">${c.label}</button>`)}`);
    chipsEl.hidden = !chips.length;
  }

  function appendEntry(entry, index) {
    messagesEl.append(fromHtml(entry.from === "bot" ? BotMessage(entry.msg, index) : UserMessage(entry.text)));
  }

  function scrollToLast() {
    requestAnimationFrame(() => {
      const last = messagesEl.lastElementChild;
      messagesEl.scrollTop = last ? last.offsetTop - messagesEl.offsetTop - 8 : messagesEl.scrollHeight;
    });
  }

  function renderAll() {
    messagesEl.replaceChildren();
    history.forEach(appendEntry);
    const bot = lastBot();
    renderChips(bot?.chips ?? []);
    face.src = MOOD_FACE[bot?.mood] ?? MASCOT.face.normal;
    scrollToLast();
  }

  function pushBot(msg) {
    history.push({ from: "bot", msg });
    persist();
    appendEntry(history.at(-1), history.length - 1);
    renderChips(msg.chips);
    face.src = MOOD_FACE[msg.mood] ?? MASCOT.face.normal;
    scrollToLast();
  }

  function ask({ text, intent }) {
    const question = (text ?? "").trim();
    if ((!question && !intent) || busy) return;
    busy = true;
    history.push({ from: "user", text: question });
    persist();
    appendEntry(history.at(-1));
    renderChips([]);

    face.src = MASCOT.face.thinking;
    const typing = fromHtml(html`<div class="chat-msg chat-msg--bot" aria-label="${t("faq.typing")}">
      <img src="${MASCOT.face.thinking}" alt="" width="32" height="32">
      <div class="chat-msg__bubble"><span class="chat-typing"><span></span><span></span><span></span></span></div>
    </div>`);
    messagesEl.append(typing);
    messagesEl.scrollTop = messagesEl.scrollHeight;

    setTimeout(() => {
      typing.remove();
      pushBot(allowQuestion() ? answer({ intent, question }) : rateLimitedMessage());
      busy = false;
    }, 450 + Math.min(question.length * 12, 600));
  }

  function setOpen(open) {
    panel.hidden = !open;
    launcher.setAttribute("aria-expanded", String(open));
    launcher.setAttribute("aria-label", open ? t("faq.close") : t("faq.open"));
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
    if (event.key !== "Escape" || panel.hidden || document.querySelector(".modal, .tour")) return;
    setOpen(false);
    launcher.focus();
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    ask({ text: input.value });
    input.value = "";
  });

  chipsEl.addEventListener("click", (event) => {
    const chip = event.target.closest(".chip");
    if (chip) ask({ text: chip.textContent, intent: chip.dataset.intent });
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
  if (!history.length && getSettings().chatbotGreeting) badge.hidden = false;
}
