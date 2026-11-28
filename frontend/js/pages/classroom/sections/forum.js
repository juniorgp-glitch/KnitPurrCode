/** Classroom section: Discussion forum — thread list, thread view with replies, new thread, pin (teacher). */
import { bindValidation, withBusy } from "../../../components/form.js";
import { icon } from "../../../components/icons.js";
import { toast } from "../../../components/toast.js";
import { Avatar, Badge } from "../../../components/ui.js";
import { UserName } from "../../../components/user-name.js";
import { t } from "../../../i18n/index.js";
import { roleLabel } from "../../../services/auth.service.js";
import { addReply, createThread, getThreads, setPinned } from "../../../services/coursework.service.js";
import { html, qs, render } from "../../../utils/dom.js";
import { relativeDays } from "../../../utils/text.js";
import { textLength } from "../../../utils/validation.js";
import { Empty, SectionHeader } from "./shared.js";

const when = (daysAgo) => relativeDays(new Date(Date.now() - daysAgo * 86_400_000).toISOString());

function Author(person, daysAgo) {
  return html`<div class="post__author">${Avatar(person)}<div><strong>${person ? UserName(person.name, person.badge) : "—"}</strong>
    <span class="muted small">${person ? roleLabel(person.role) : ""} · ${when(daysAgo)}</span></div></div>`;
}

export async function renderForum(el, ctx, { threadId = null } = {}) {
  const { course, user, isTeacher } = ctx;
  const threads = await getThreads(course.id);

  if (threadId) {
    const thread = threads.find((th) => th.id === threadId);
    if (!thread) return renderForum(el, ctx);
    render(
      el,
      html`<button type="button" class="btn btn--ghost btn--sm" data-back>${icon("arrowLeft")} ${t("forum.back")}</button>
      <article class="card post post--main">
        <div class="post__head">${Author(thread.author, thread.daysAgo)}${thread.pinned ? Badge(t("forum.pinned"), "info") : ""}</div>
        <h2>${thread.title}</h2>
        <p>${thread.body}</p>
        ${isTeacher ? html`<button type="button" class="btn btn--outline btn--sm" data-pin>${icon("pin")} ${thread.pinned ? t("forum.unpin") : t("forum.pin")}</button>` : ""}
      </article>
      <h3 class="subhead">${t("forum.replies", { count: thread.replies.length })}</h3>
      <div class="replies">${thread.replies.map((r) => html`<article class="card post">${Author(r.author, r.daysAgo)}<p>${r.body}</p></article>`)}</div>
      <form class="card form reply-form" id="reply-form" novalidate>
        <div class="field">
          <label class="field__label" for="reply-body">${t("forum.yourReply")}</label>
          <textarea class="field__input" id="reply-body" name="body" rows="3" maxlength="600" placeholder="${t("forum.replyPh")}"></textarea>
          <span class="field__error" aria-live="polite"></span>
        </div>
        <div class="btn-row"><button type="submit" class="btn btn--primary">${icon("reply")} ${t("forum.reply")}</button></div>
      </form>`,
    );

    qs("[data-back]", el).addEventListener("click", () => renderForum(el, ctx));
    qs("[data-pin]", el)?.addEventListener("click", async () => {
      await setPinned(thread.id, !thread.pinned);
      toast(thread.pinned ? t("forum.unpinned") : t("forum.pinnedToast"));
      renderForum(el, ctx, { threadId: thread.id });
    });
    const form = qs("#reply-form", el);
    const validation = bindValidation(form, { body: (v) => textLength(v, { min: 2, max: 600, label: t("forum.yourReply") }) });
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (!validation.validateAll()) return;
      await withBusy(qs("button[type='submit']", form), t("common.sending"), () => addReply(thread.id, user, validation.values().body.trim()));
      toast(t("forum.replied"));
      renderForum(el, ctx, { threadId: thread.id });
    });
    return;
  }

  render(
    el,
    html`${SectionHeader({ id: "forum", title: t("ws.nav.forum"), subtitle: t("forum.subtitle"), actions: html`<button type="button" class="btn btn--primary" data-new-thread>${icon("plus")} ${t("forum.newThread")}</button>` })}
    <form class="card form new-thread" id="thread-form" novalidate hidden>
      <div class="field">
        <label class="field__label" for="thread-title">${t("forum.title")}</label>
        <input class="field__input" id="thread-title" name="title" maxlength="90" placeholder="${t("forum.titlePh")}">
        <span class="field__error" aria-live="polite"></span>
      </div>
      <div class="field">
        <label class="field__label" for="thread-body">${t("forum.message")}</label>
        <textarea class="field__input" id="thread-body" name="body" rows="4" maxlength="800" placeholder="${t("forum.messagePh")}"></textarea>
        <span class="field__error" aria-live="polite"></span>
      </div>
      <p class="small muted">${icon("lightbulb")} ${t("forum.tip")}</p>
      <div class="btn-row"><button type="submit" class="btn btn--primary">${t("forum.publish")}</button><button type="button" class="btn btn--outline" data-cancel>${t("common.cancel")}</button></div>
    </form>
    ${threads.length
      ? html`<ul class="thread-list">${threads.map((th) => html`<li>
          <button type="button" class="card card--hover thread" data-thread="${th.id}">
            ${Avatar(th.author)}
            <div class="thread__text">
              <strong>${th.pinned ? html`${icon("pin")} ` : ""}${th.title}</strong>
              <span class="muted small">${th.author?.name ?? ""} · ${when(th.daysAgo)}</span>
            </div>
            <span class="thread__count">${icon("forum")} ${th.replies.length}</span>
          </button>
        </li>`)}</ul>`
      : Empty({ text: t("forum.empty"), mood: "thinking" })}`,
  );

  const form = qs("#thread-form", el);
  const validation = bindValidation(form, {
    title: (v) => textLength(v, { min: 5, max: 90, label: t("forum.title") }),
    body: (v) => textLength(v, { min: 10, max: 800, label: t("forum.message") }),
  });
  qs("[data-new-thread]", el).addEventListener("click", () => {
    form.hidden = false;
    form.elements.title.focus();
  });
  qs("[data-cancel]", form).addEventListener("click", () => (form.hidden = true));
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!validation.validateAll()) return;
    const { title, body } = validation.values();
    const thread = await withBusy(qs("button[type='submit']", form), t("common.sending"), () => createThread(course.id, user, { title: title.trim(), body: body.trim() }));
    toast(t("forum.published"));
    renderForum(el, ctx, { threadId: thread.id });
  });

  el.onclick = (event) => {
    const item = event.target.closest("[data-thread]");
    if (item) renderForum(el, ctx, { threadId: item.dataset.thread });
  };
}
