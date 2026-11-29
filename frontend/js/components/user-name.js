/**
 * Layer 2: a user's name, coloured by the recognition they chose to show
 * (Hacker: all Hacker challenges; Flawless: every challenge passed first time; alternate: both).
 * A small symbol accompanies the colour so it doesn't rely on colour alone.
 */
import { t } from "../i18n/index.js";
import { html } from "../utils/dom.js";

const SYMBOL = { hacker: "⌨", flawless: "✦", alternate: "✦" };

/**
 * cosmetics (bought in the shop with paw coins): { name: "name-gold", title: "title-legend" }
 * add a colour / effect to the name and a small title after it.
 */
export function UserName(name, badge = "none", { className = "", cosmetics = null } = {}) {
  const fx = cosmetics?.name ? `uname--fx uname--${cosmetics.name}` : "";
  const title = cosmetics?.title ? html`<span class="uname__title">${t(`shop.items.${cosmetics.title}`)}</span>` : "";
  if (!badge || badge === "none") return html`<span class="uname ${fx} ${className}"><span class="uname__text">${name}</span>${title}</span>`;
  return html`<span class="uname uname--${badge} ${fx} ${className}" title="${t(`achievements.badge.${badge}`)}"><span class="uname__text">${name}</span><span class="uname__mark" aria-hidden="true">${SYMBOL[badge]}</span><span class="sr-only"> (${t(`achievements.badge.${badge}`)})</span>${title}</span>`;
}
