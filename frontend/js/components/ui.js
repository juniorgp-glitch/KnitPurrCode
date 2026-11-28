/** Layer 2: small presentational components (avatar, progress, badges, blocks). */
import { html } from "../utils/dom.js";
import { catSilhouette } from "./icons.js";

export function Avatar(user, { size = "" } = {}) {
  const label = user?.name ? `Foto de perfil de ${user.name}` : "Foto de perfil";
  return html`<span class="avatar ${size ? `avatar--${size}` : ""}" role="img" aria-label="${label}">${catSilhouette()}</span>`;
}

export function ProgressBar(value, { label = "Progreso" } = {}) {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  return html`<div class="progress" role="progressbar" aria-label="${label}" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100">
    <div class="progress__bar" style="width:${pct}%"></div>
  </div>`;
}

export function Badge(text, tone = "") {
  return html`<span class="badge ${tone ? `badge--${tone}` : ""}">${text}</span>`;
}

/** Read-only preview of a block program (the real editor comes later). */
export function BlockPreview(blocks) {
  const renderBlock = (block) => html`
    <div class="block-group">
      <span class="block block--${block.kind} ${block.bug ? "block--bug" : ""}" ${block.bug ? 'title="Aquí hay algo raro…"' : ""}>
        ${block.text}${block.value ? html` <em>${block.value}</em>` : ""}
      </span>
      ${block.children?.length ? html`<div class="block-group block-group--nested">${block.children.map(renderBlock)}</div>` : ""}
    </div>`;
  return html`<div class="block-preview">${blocks.map(renderBlock)}</div>`;
}
