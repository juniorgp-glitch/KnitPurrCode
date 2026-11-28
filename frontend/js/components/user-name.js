/**
 * Layer 2: a user's name, coloured by the recognition they chose to show
 * (Hacker: all Hacker challenges; Flawless: every challenge passed first time; alternate: both).
 * A small symbol accompanies the colour so it doesn't rely on colour alone.
 */
import { t } from "../i18n/index.js";
import { html } from "../utils/dom.js";

const SYMBOL = { hacker: "⌨", flawless: "✦", alternate: "✦" };

export function UserName(name, badge = "none", { className = "" } = {}) {
  if (!badge || badge === "none") return html`<span class="uname ${className}">${name}</span>`;
  return html`<span class="uname uname--${badge} ${className}" title="${t(`achievements.badge.${badge}`)}"><span class="uname__text">${name}</span><span class="uname__mark" aria-hidden="true">${SYMBOL[badge]}</span><span class="sr-only"> (${t(`achievements.badge.${badge}`)})</span></span>`;
}
