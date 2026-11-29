/** Layer 2: small presentational components (avatar, progress, badges, blocks, yarn decor). */
import { t } from "../i18n/index.js";
import { html, raw } from "../utils/dom.js";
import { catSilhouette } from "./icons.js";

export function Avatar(user, { size = "" } = {}) {
  const label = user?.name ? t("common.avatarOf", { name: user.name }) : t("common.avatar");
  const frame = user?.cosmetics?.frame ? `avatar--framed avatar--${user.cosmetics.frame}` : "";
  return html`<span class="avatar ${size ? `avatar--${size}` : ""} ${frame}" role="img" aria-label="${label}">${catSilhouette()}</span>`;
}

export function ProgressBar(value, { label = t("common.progress") } = {}) {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  return html`<div class="progress" role="progressbar" aria-label="${label}" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100">
    <div class="progress__bar" style="width:${pct}%"></div>
  </div>`;
}

export function Badge(text, tone = "") {
  return html`<span class="badge ${tone ? `badge--${tone}` : ""}">${text}</span>`;
}

/** Read-only preview of a block program (the interactive editor comes later). */
export function BlockPreview(blocks = []) {
  const renderBlock = (block) => html`
    <div class="block-group">
      <span class="block block--${block.kind} ${block.bug ? "block--bug" : ""}" ${block.bug ? html`title="${t("blocks.suspicious")}"` : ""}>
        ${block.text}${block.value ? html` <em>${block.value}</em>` : ""}
      </span>
      ${block.children?.length ? html`<div class="block-group block-group--nested">${block.children.map(renderBlock)}</div>` : ""}
    </div>`;
  return html`<div class="block-preview">${blocks.map(renderBlock)}</div>`;
}

/** Decorative yarn ball (SVG) in one of the palette colours. */
export function YarnBall({ color = "sky", size = 48, className = "" } = {}) {
  return raw(`<svg class="yarn-ball yarn--${color} ${className}" width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
    <circle cx="32" cy="32" r="26" class="yarn-ball__body"/>
    <g class="yarn-ball__strands" fill="none" stroke-width="2.4" stroke-linecap="round">
      <path d="M10 26c12-2 28 2 44 16"/><path d="M14 16c10 6 22 18 26 38"/><path d="M30 6.5c4 12 4 30-6 50"/>
      <path d="M8 38c14-4 30-2 46-14"/><path d="M44 10c-6 10-8 26-4 44"/>
    </g>
  </svg>`);
}

/** Wavy "loose thread" divider between sections. */
export function ThreadDivider({ color = "sky" } = {}) {
  return raw(`<div class="thread-divider" aria-hidden="true">
    <svg viewBox="0 0 1200 40" preserveAspectRatio="none"><path class="thread--${color}" d="M0 22 C 120 4, 240 38, 360 20 S 600 6, 720 22 S 960 38, 1080 18 S 1170 12, 1200 20" fill="none" stroke-width="2.5" stroke-dasharray="1 9" stroke-linecap="round"/></svg>
  </div>`);
}
