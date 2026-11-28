/** Layer 2: accessible modal dialog with focus trap, Esc and backdrop close. */
import { t } from "../i18n/index.js";
import { fromHtml, html, trapFocus } from "../utils/dom.js";
import { icon } from "./icons.js";

let idCounter = 0;

/**
 * openModal({ title, content, actions }) → { close, element }
 * `content` is an html`` template; `onOpen(dialogEl)` lets callers wire events.
 */
export function openModal({ title, content, onOpen, onClose, size = "" }) {
  const id = `modal-title-${++idCounter}`;
  const previouslyFocused = document.activeElement;
  const el = fromHtml(html`
    <div class="modal" role="presentation">
      <div class="modal__dialog ${size ? `modal__dialog--${size}` : ""}" role="dialog" aria-modal="true" aria-labelledby="${id}">
        <button type="button" class="btn btn--ghost btn--icon modal__close" data-close aria-label="${t("common.close")}">${icon("close")}</button>
        <h2 id="${id}" class="h3">${title}</h2>
        <div class="modal__content">${content}</div>
      </div>
    </div>`);

  const dialog = el.querySelector(".modal__dialog");
  const releaseTrap = trapFocus(dialog);

  function close() {
    releaseTrap();
    document.removeEventListener("keydown", onKey);
    document.body.style.overflow = "";
    el.remove();
    previouslyFocused?.focus?.();
    onClose?.();
  }

  function onKey(event) {
    if (event.key === "Escape") close();
  }

  el.addEventListener("click", (event) => {
    if (event.target === el || event.target.closest("[data-close]")) close();
  });
  document.addEventListener("keydown", onKey);

  document.body.append(el);
  document.body.style.overflow = "hidden";
  onOpen?.(dialog, close);
  (dialog.querySelector("[autofocus]") ?? dialog.querySelector(".modal__close")).focus();

  return { close, element: dialog };
}
