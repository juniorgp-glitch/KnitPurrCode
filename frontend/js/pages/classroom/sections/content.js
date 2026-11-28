/** Classroom section: Course content — units (accordion) with lessons that can be marked as done. */
import { icon } from "../../../components/icons.js";
import { toast } from "../../../components/toast.js";
import { ProgressBar } from "../../../components/ui.js";
import { t } from "../../../i18n/index.js";
import { getContent, setLessonDone } from "../../../services/coursework.service.js";
import { html, render } from "../../../utils/dom.js";
import { Empty, SectionHeader } from "./shared.js";

const TYPE_ICON = { reading: "book", video: "video", example: "blocks" };

export async function renderContent(el, ctx) {
  const { course, user, isTeacher } = ctx;
  const units = await getContent(course.id, user);
  const totalLessons = units.reduce((s, u) => s + u.lessons.length, 0);
  const done = units.reduce((s, u) => s + u.doneCount, 0);

  render(
    el,
    html`${SectionHeader({ id: "content", title: t("ws.nav.content"), subtitle: t("content.subtitle", { units: units.length, lessons: totalLessons }) })}
    ${!isTeacher && totalLessons
      ? html`<div class="card content-progress"><div class="progress-label"><span>${t("content.read")}</span><span>${done}/${totalLessons}</span></div>${ProgressBar((done / totalLessons) * 100)}</div>`
      : ""}
    ${units.length
      ? html`<div class="units">${units.map((unit, i) => html`<details class="unit card" ${i === 0 ? "open" : ""}>
          <summary>
            <span class="unit__num">${i + 1}</span>
            <span class="unit__title">${unit.title}</span>
            ${isTeacher ? "" : html`<span class="badge ${unit.doneCount === unit.lessons.length ? "badge--ok" : "badge--plain"}">${unit.doneCount}/${unit.lessons.length}</span>`}
            ${icon("chevronDown", { className: "unit__chevron" })}
          </summary>
          <ul class="lessons">${unit.lessons.map((l) => html`<li class="lesson ${l.done ? "is-done" : ""}">
            <span class="lesson__icon">${icon(TYPE_ICON[l.type])}</span>
            <div><strong>${l.title}</strong><span class="muted small">${t(`content.types.${l.type}`)} · ${t("content.minutes", { count: l.minutes })}</span></div>
            ${isTeacher
              ? ""
              : html`<label class="lesson__check"><input type="checkbox" data-lesson="${l.id}" ${l.done ? "checked" : ""}><span>${t("content.markDone")}</span></label>`}
          </li>`)}</ul>
        </details>`)}</div>`
      : Empty({ text: t("content.empty"), mood: "thinking" })}`,
  );

  el.onchange = async (event) => {
    const box = event.target.closest("[data-lesson]");
    if (!box) return;
    box.disabled = true;
    await setLessonDone(box.dataset.lesson, user, box.checked);
    toast(box.checked ? t("content.doneToast") : t("content.undoneToast"));
    renderContent(el, ctx);
  };
}
