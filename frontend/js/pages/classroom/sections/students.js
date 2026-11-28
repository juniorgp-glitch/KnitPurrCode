/** Classroom section (teacher only): students and their progress. */
import { Avatar, ProgressBar } from "../../../components/ui.js";
import { t } from "../../../i18n/index.js";
import { html, render } from "../../../utils/dom.js";
import { SectionHeader, StatusBadge } from "./shared.js";

export function renderStudents(el, ctx) {
  const rows = ctx.classroom.studentRows;
  render(
    el,
    html`${SectionHeader({ id: "students", title: t("ws.nav.students"), subtitle: t("common.studentsCount", { count: rows.length }) })}
    <div class="card table-wrap">
      <table class="table">
        <caption class="sr-only">${t("students.caption")}</caption>
        <thead><tr><th scope="col">${t("students.student")}</th><th scope="col">${t("students.state")}</th><th scope="col">${t("students.completed")}</th><th scope="col">${t("students.progress")}</th></tr></thead>
        <tbody>${rows.map((r) => html`<tr>
          <td><span class="who">${Avatar(r)} ${r.name}</span></td>
          <td>${StatusBadge(r.current)}</td>
          <td>${r.completed}</td>
          <td>${ProgressBar(r.progress, { label: t("students.progressOf", { name: r.name }) })}</td>
        </tr>`)}</tbody>
      </table>
    </div>`,
  );
}
