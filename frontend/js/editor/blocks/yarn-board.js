/**
 * Free board for the block editor. Blocks dragged from the palette land wherever they are
 * dropped, as loose pieces. A loose piece is not part of the program until the student ties it
 * with a yarn thread: drag from its knot (the little yarn ball) to a block of the program and the
 * piece is tied right after that block (or into an empty body). Loose pieces can be moved freely;
 * the main yarn ball (where the program starts) can be moved too.
 */

const SVG_NS = "http://www.w3.org/2000/svg";

/** Yarn path from (x1,y1) to (x2,y2): a soft, hanging curve. */
export function yarnPath(x1, y1, x2, y2) {
  const sag = Math.min(120, Math.abs(x2 - x1) * 0.25 + Math.abs(y2 - y1) * 0.15 + 30);
  return `M ${x1} ${y1} C ${x1 - 40} ${y1 + sag}, ${x2 - 60} ${y2 + sag * 0.4}, ${x2} ${y2}`;
}

export function enableYarnBoard({ canvas, isReadonly, getZoom = () => 1, onMovePiece, onMoveProgram, findTie, onTie, onTieFail, onSelectPiece, onDropOnPalette }) {
  let active = null;

  const board = () => canvas.querySelector(".kb-board");
  const toBoard = (x, y) => {
    const r = board().getBoundingClientRect();
    const z = getZoom(); // the board is zoomed with CSS zoom: convert screen pixels to board units
    return { x: (x - r.left) / z, y: (y - r.top) / z };
  };

  function clearHover() {
    canvas.querySelectorAll(".kb-tie-target").forEach((el) => el.classList.remove("kb-tie-target"));
  }

  canvas.addEventListener(
    "pointerdown",
    (event) => {
      if (isReadonly() || (event.button !== 0 && event.pointerType === "mouse")) return;
      const knot = event.target.closest("[data-knot]");
      const piece = event.target.closest("[data-loose]");
      const spool = event.target.closest("[data-spool]");
      if (!knot && !piece && !spool) return;
      if (!knot && event.target.closest("input, select, textarea, button:not([data-spool])")) return;
      event.stopPropagation(); // the regular drag and drop must not start
      event.preventDefault();
      const start = toBoard(event.clientX, event.clientY);
      if (knot) {
        const k = knot.getBoundingClientRect();
        const from = toBoard(k.left + k.width / 2, k.top + k.height / 2);
        const svg = board().querySelector(".kb-threads");
        const path = document.createElementNS(SVG_NS, "path");
        path.setAttribute("class", "kb-thread kb-thread--live");
        svg.append(path);
        active = { type: "thread", id: knot.dataset.knot, from, path, target: null };
        document.body.classList.add("kb-tying");
      } else if (piece) {
        onSelectPiece?.(piece.dataset.loose);
        active = { type: "move", el: piece, id: piece.dataset.loose, start, x0: piece.offsetLeft, y0: piece.offsetTop };
      } else {
        const prog = canvas.querySelector(".kb-program");
        active = { type: "program", el: prog, start, x0: prog.offsetLeft, y0: prog.offsetTop };
      }
      try {
        canvas.setPointerCapture(event.pointerId);
      } catch {
        // best effort
      }
    },
    true,
  );

  window.addEventListener("pointermove", (event) => {
    if (!active) return;
    event.preventDefault();
    const p = toBoard(event.clientX, event.clientY);
    if (active.type === "thread") {
      active.path.setAttribute("d", yarnPath(active.from.x, active.from.y, p.x, p.y));
      clearHover();
      active.target = findTie(active.id, event.clientX, event.clientY);
      active.target?.el?.classList.add("kb-tie-target");
      return;
    }
    const x = Math.max(0, active.x0 + p.x - active.start.x);
    const y = Math.max(0, active.y0 + p.y - active.start.y);
    active.el.style.left = `${x}px`;
    active.el.style.top = `${y}px`;
    active.moved = { x, y };
    active.over = { x: event.clientX, y: event.clientY };
  });

  function finish(cancel) {
    if (!active) return;
    const done = active;
    active = null;
    document.body.classList.remove("kb-tying");
    clearHover();
    if (done.type === "thread") {
      done.path.remove();
      if (cancel) return;
      if (done.target?.ok) onTie(done.id, done.target);
      else if (done.target) onTieFail(done.target);
      return;
    }
    if (!done.moved || cancel) return;
    // A loose piece dropped back on the palette is deleted
    if (done.type === "move" && done.over && onDropOnPalette?.(done.id, done.over)) return;
    if (done.type === "move") onMovePiece(done.id, done.moved);
    else onMoveProgram(done.moved);
  }

  window.addEventListener("pointerup", () => finish(false));
  window.addEventListener("pointercancel", () => finish(true));
  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape") finish(true);
  });
}
