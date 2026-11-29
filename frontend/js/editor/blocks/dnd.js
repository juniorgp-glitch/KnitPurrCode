/**
 * Pointer-based drag and drop (mouse, pen and touch). Statement blocks drop between other
 * statements (an insertion line shows where); expression blocks drop into hollow slots.
 * Dropping a block back on the palette deletes it. Statement blocks from the palette, and program
 * blocks dropped on empty space, land loose on the board (see yarn-board.js).
 */

const THRESHOLD = 5;
const INTERACTIVE = "input, select, textarea, button, a";

export function enableDragAndDrop({ root, canvas, palette, describe, validate, onDrop }) {
  let pending = null;
  let drag = null;
  const indicator = document.createElement("div");
  indicator.className = "kb-indicator";
  indicator.hidden = true;
  document.body.append(indicator);

  function sourceFrom(target) {
    if (target.closest(INTERACTIVE)) return null;
    const paletteItem = target.closest("[data-palette]");
    if (paletteItem && palette.contains(paletteItem)) {
      return { el: paletteItem, palette: paletteItem.dataset.palette, kind: paletteItem.dataset.kind };
    }
    const block = target.closest("[data-drag]");
    if (block && canvas.contains(block) && !root.classList.contains("is-readonly")) {
      return { el: block, id: block.dataset.id, kind: block.dataset.drag };
    }
    return null;
  }

  function onPointerDown(event) {
    if (event.button !== 0 && event.pointerType === "mouse") return;
    const source = sourceFrom(event.target);
    if (!source) return;
    pending = { source, x: event.clientX, y: event.clientY, pointerId: event.pointerId };
  }

  function start(event) {
    const { source } = pending;
    const rect = source.el.getBoundingClientRect();
    const ghost = source.el.cloneNode(true);
    ghost.classList.add("kb-ghost");
    ghost.querySelectorAll("[id]").forEach((el) => el.removeAttribute("id"));
    ghost.style.width = `${Math.min(rect.width, 520)}px`;
    document.body.append(ghost);
    drag = {
      source: { ...source, ...describe(source) },
      ghost,
      offsetX: Math.min(event.clientX - rect.left, 60),
      offsetY: Math.min(event.clientY - rect.top, 24),
      target: null,
    };
    source.el.classList.add("is-dragging");
    document.body.classList.add("kb-dragging");
    try {
      root.setPointerCapture?.(pending.pointerId);
    } catch {
      // pointer capture is best effort
    }
  }

  function findStackTarget(x, y) {
    const els = document.elementsFromPoint(x, y);
    if (els.some((el) => palette.contains(el))) return { trash: true };
    const stack = els.map((el) => el.closest?.(".kb-stack")).find((s) => s && canvas.contains(s) && !drag.source.el.contains(s));
    if (!stack) return null;
    const children = [...stack.children].filter((c) => c.classList.contains("kb-stmt") && !c.classList.contains("is-dragging"));
    let index = children.length;
    for (let i = 0; i < children.length; i++) {
      const r = children[i].getBoundingClientRect();
      if (y < r.top + r.height / 2) {
        index = i;
        break;
      }
    }
    // Index in the model counts the dragged element too when it lives in this stack
    const all = [...stack.children].filter((c) => c.classList.contains("kb-stmt"));
    const modelIndex = index < children.length ? all.indexOf(children[index]) : all.length;
    const ref = children[index] ?? children[children.length - 1];
    const sr = stack.getBoundingClientRect();
    let lineY;
    if (!children.length) lineY = sr.top + 6;
    else if (index < children.length) lineY = children[index].getBoundingClientRect().top - 2;
    else lineY = ref.getBoundingClientRect().bottom + 1;
    return { stack: { owner: stack.dataset.owner, key: stack.dataset.key, index: modelIndex }, line: { x: sr.left, y: lineY, width: sr.width } };
  }

  function findSlotTarget(x, y) {
    const els = document.elementsFromPoint(x, y);
    if (els.some((el) => palette.contains(el))) return { trash: true };
    const slotEl = els.map((el) => el.closest?.("[data-drop='expr']")).find((s) => s && canvas.contains(s) && !drag.source.el.contains(s) && !s.classList.contains("kb-ghost"));
    return slotEl ? { slot: slotEl.dataset.id, el: slotEl } : null;
  }

  function move(event) {
    const { clientX: x, clientY: y } = event;
    drag.ghost.style.transform = `translate(${x - drag.offsetX}px, ${y - drag.offsetY}px)`;
    canvas.querySelector(".kb-drop-target")?.classList.remove("kb-drop-target");
    indicator.hidden = true;
    let target = drag.source.kind === "expr" ? findSlotTarget(x, y) : findStackTarget(x, y);
    // Statement blocks from the palette land loose on the board (they are tied later with a yarn
    // thread); blocks of the program dropped on empty board space are untied and left loose.
    if (drag.source.kind !== "expr" && !target?.trash && (drag.source.palette || !target)) {
      const els = document.elementsFromPoint(x, y);
      if (els.some((el) => el === canvas || canvas.contains(el))) target = { board: { x: x - drag.offsetX, y: y - drag.offsetY } };
    }
    drag.target = target && validate(drag.source, target) ? target : target?.trash && drag.source.id ? target : null;
    palette.classList.toggle("is-trash", Boolean(drag.target?.trash));
    if (drag.target?.el) drag.target.el.classList.add("kb-drop-target");
    if (drag.target?.line) {
      Object.assign(indicator.style, { left: `${drag.target.line.x}px`, top: `${drag.target.line.y}px`, width: `${drag.target.line.width}px` });
      indicator.hidden = false;
    }
    // Auto-scroll the canvas near its edges
    const cr = canvas.getBoundingClientRect();
    if (y < cr.top + 40) canvas.scrollTop -= 12;
    else if (y > cr.bottom - 40) canvas.scrollTop += 12;
  }

  function finish(cancelled) {
    if (drag) {
      drag.ghost.remove();
      drag.source.el.classList.remove("is-dragging");
      canvas.querySelector(".kb-drop-target")?.classList.remove("kb-drop-target");
      palette.classList.remove("is-trash");
      document.body.classList.remove("kb-dragging");
      indicator.hidden = true;
      if (!cancelled && drag.target) onDrop(drag.source, drag.target);
      // Swallow the click that follows a drag
      const swallow = (e) => {
        e.stopPropagation();
        e.preventDefault();
      };
      window.addEventListener("click", swallow, { capture: true, once: true });
      setTimeout(() => window.removeEventListener("click", swallow, { capture: true }), 0);
    }
    pending = null;
    drag = null;
  }

  root.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointermove", (event) => {
    if (!pending) return;
    if (!drag) {
      if (Math.hypot(event.clientX - pending.x, event.clientY - pending.y) < THRESHOLD) return;
      start(event);
    }
    event.preventDefault();
    move(event);
  });
  window.addEventListener("pointerup", () => finish(false));
  window.addEventListener("pointercancel", () => finish(true));
  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && drag) finish(true);
  });

  return {
    isDragging: () => Boolean(drag),
    destroy() {
      indicator.remove();
      root.removeEventListener("pointerdown", onPointerDown);
    },
  };
}
