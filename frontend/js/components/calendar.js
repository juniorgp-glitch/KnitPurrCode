/** Layer 2: month calendar with deadline and class-session markers (dashboard, as in the PDF). */
import { t } from "../i18n/index.js";
import { html, qs, render } from "../utils/dom.js";
import { formatDate, formatMonth, weekdayNames } from "../utils/text.js";
import { icon } from "./icons.js";

const toKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/**
 * mountCalendar(container, events) — events: [{ date: "YYYY-MM-DD", type: "deadline"|"session", title, course, href }]
 */
export function mountCalendar(container, events) {
  const today = new Date();
  let month = new Date(today.getFullYear(), today.getMonth(), 1);
  let selected = toKey(today);
  const byDay = events.reduce((map, e) => map.set(e.date, [...(map.get(e.date) ?? []), e]), new Map());

  function DayList(key) {
    const list = (byDay.get(key) ?? []).sort((a, b) => (a.type === b.type ? 0 : a.type === "deadline" ? -1 : 1));
    const [y, m, d] = key.split("-").map(Number);
    return html`<div class="calendar__agenda">
      <h4>${formatDate(new Date(y, m - 1, d), { weekday: true })}</h4>
      ${list.length
        ? html`<ul>${list.map((e) => html`<li>
            <span class="dot dot--${e.course?.color ?? "sky"}" aria-hidden="true"></span>
            <a href="${e.href}"><strong>${e.type === "deadline" ? t("calendar.deadline") : e.title}</strong>
            <span>${e.type === "deadline" ? e.title : ""}${e.type === "deadline" ? " · " : ""}${e.course?.name ?? ""}</span></a>
          </li>`)}</ul>`
        : html`<p class="muted small">${t("calendar.empty")}</p>`}
    </div>`;
  }

  function draw() {
    const first = new Date(month);
    const offset = (first.getDay() + 6) % 7; // Monday first
    const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < offset; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(month.getFullYear(), month.getMonth(), d));
    while (cells.length % 7) cells.push(null);

    render(
      container,
      html`<div class="calendar">
        <div class="calendar__head">
          <button type="button" class="btn btn--ghost btn--icon btn--sm" data-cal="prev" aria-label="${t("calendar.prev")}">${icon("chevronLeft")}</button>
          <h3 class="calendar__month" aria-live="polite">${formatMonth(month)}</h3>
          <button type="button" class="btn btn--ghost btn--icon btn--sm" data-cal="next" aria-label="${t("calendar.next")}">${icon("chevronRight")}</button>
          <button type="button" class="btn btn--outline btn--sm" data-cal="today">${t("calendar.today")}</button>
        </div>
        <div class="calendar__grid">
          ${weekdayNames("short").map((w) => html`<div class="calendar__weekday" aria-hidden="true">${w}</div>`)}
          ${cells.map((date) => {
            if (!date) return html`<div class="calendar__cell calendar__cell--empty" aria-hidden="true"></div>`;
            const key = toKey(date);
            const list = byDay.get(key) ?? [];
            const deadlines = list.filter((e) => e.type === "deadline");
            const sessions = list.filter((e) => e.type === "session");
            const label = `${formatDate(date)}${deadlines.length ? `, ${t("calendar.deadlinesCount", { count: deadlines.length })}` : ""}${sessions.length ? `, ${t("calendar.sessionsCount", { count: sessions.length })}` : ""}`;
            return html`<button type="button" class="calendar__cell ${key === toKey(today) ? "is-today" : ""} ${key === selected ? "is-selected" : ""} ${deadlines.length ? "has-deadline" : ""}" data-day="${key}" aria-label="${label}" aria-pressed="${String(key === selected)}">
              <span class="calendar__num">${date.getDate()}</span>
              <span class="calendar__dots">${list.slice(0, 3).map((e) => html`<span class="dot dot--${e.type === "deadline" ? "deadline" : e.course?.color ?? "sky"}"></span>`)}</span>
            </button>`;
          })}
        </div>
        <div class="calendar__legend"><span><span class="dot dot--deadline"></span>${t("calendar.deadline")}</span><span><span class="dot dot--sky"></span>${t("calendar.classSession")}</span></div>
        ${DayList(selected)}
      </div>`,
    );
  }

  container.addEventListener("click", (event) => {
    const nav = event.target.closest("[data-cal]");
    const day = event.target.closest("[data-day]");
    if (nav) {
      const action = nav.dataset.cal;
      if (action === "today") {
        month = new Date(today.getFullYear(), today.getMonth(), 1);
        selected = toKey(today);
      } else {
        month = new Date(month.getFullYear(), month.getMonth() + (action === "next" ? 1 : -1), 1);
      }
      draw();
      qs(`[data-cal="${action}"]`, container)?.focus();
    } else if (day) {
      selected = day.dataset.day;
      draw();
      qs(`[data-day="${selected}"]`, container)?.focus();
    }
  });

  draw();
}
