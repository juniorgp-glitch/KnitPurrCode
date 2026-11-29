/** Shared building blocks for classroom sections. */
import { icon } from "../../../components/icons.js";
import { Badge } from "../../../components/ui.js";
import { YarnRoller } from "../../../components/yarn-loader.js";
import { MASCOT } from "../../../config/constants.js";
import { t } from "../../../i18n/index.js";
import { statusLabel, STATUS_TONE } from "../../../services/classroom.service.js";
import { html } from "../../../utils/dom.js";
import { formatDate, relativeDays } from "../../../utils/text.js";

export function SectionHeader({ id, title, subtitle, actions = "" }) {
  return html`<header class="section-head" data-tour="section">
    <div>
      <h2 id="${id}-title">${title}</h2>
      ${subtitle ? html`<p class="muted">${subtitle}</p>` : ""}
    </div>
    ${actions ? html`<div class="btn-row">${actions}</div>` : ""}
  </header>`;
}

export function DueBadge(item) {
  const overdue = item.dueInDays < 0;
  return html`<span class="badge badge--plain ${overdue ? "badge--danger" : ""}">${icon("calendar")} ${overdue ? t("assignments.overdue") : t("assignments.due")} ${relativeDays(item.dueAt)} · ${formatDate(item.dueAt)}</span>`;
}

export const StatusBadge = (status) => Badge(statusLabel(status), STATUS_TONE[status]);

export function Empty({ text, mood = "normal", action = "" }) {
  const img = { normal: MASCOT.normal, sad: MASCOT.sad, thinking: MASCOT.thinking }[mood];
  return html`<div class="empty card"><img src="${img}" alt="" width="140" height="160" loading="lazy"><p>${text}</p>${action}</div>`;
}

export const loadingState = () => html`<div class="section-loading section-loading--yarn" role="status">${YarnRoller()}<span>${t("common.loadingScreen")}</span></div>`;
