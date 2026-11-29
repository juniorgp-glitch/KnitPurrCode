/** Layer 2: the paw-print coin (KnitPurrCode's only currency, earned with achievements). */
import { html, raw } from "../utils/dom.js";

const PAW = `<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="15" fill="#f6c443" stroke="#c98e12" stroke-width="2"/><circle cx="16" cy="16" r="11.5" fill="none" stroke="#fbe08c" stroke-width="1.2"/><g fill="#9a6408"><ellipse cx="16" cy="19.5" rx="5" ry="4.2"/><ellipse cx="10.4" cy="14.2" rx="2" ry="2.5"/><ellipse cx="14" cy="10.8" rx="2" ry="2.6"/><ellipse cx="18" cy="10.8" rx="2" ry="2.6"/><ellipse cx="21.6" cy="14.2" rx="2" ry="2.5"/></g></svg>`;

export const PawCoin = (size = "1em") => html`<span class="paw-coin" style="--coin:${size}">${raw(PAW)}</span>`;
export const Coins = (amount, size) => html`<span class="coins">${PawCoin(size)}<strong>${amount}</strong></span>`;
