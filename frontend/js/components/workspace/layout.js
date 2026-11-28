/**
 * Layer 2: workspace layout controller (classroom view).
 *
 * Three CSS-grid columns: sidebar | main | tutor. Both side panels start collapsed.
 * Expanding one widens its grid track so the main column is pushed (not overlapped).
 * - ≥ 1280px: both panels can be open at the same time.
 * - 900–1279px: opening one collapses the other so the content stays readable.
 * - < 900px: panels become drawers with a backdrop (orderly overlay on small screens).
 */
const WIDE = window.matchMedia("(min-width: 1280px)");
const MOBILE = window.matchMedia("(max-width: 899px)");

export function createWorkspaceLayout(root) {
  const backdrop = root.querySelector(".ws-backdrop");
  const listeners = new Set();
  const state = { sidebar: false, tutor: false };

  function apply() {
    root.dataset.sidebar = state.sidebar ? "expanded" : "collapsed";
    root.dataset.tutor = state.tutor ? "expanded" : "collapsed";
    root.querySelectorAll("[data-ws-toggle='sidebar']").forEach((b) => b.setAttribute("aria-expanded", String(state.sidebar)));
    root.querySelectorAll("[data-ws-toggle='tutor']").forEach((b) => b.setAttribute("aria-expanded", String(state.tutor)));
    if (backdrop) backdrop.hidden = !(MOBILE.matches && (state.sidebar || state.tutor));
    listeners.forEach((fn) => fn({ ...state }));
    // Let fixed elements (yarn ball) recompute their track once the grid transition ends
    setTimeout(() => document.dispatchEvent(new CustomEvent("kpc:layout-change")), 320);
  }

  function set(panel, open) {
    state[panel] = open;
    if (open && !WIDE.matches) state[panel === "sidebar" ? "tutor" : "sidebar"] = false;
    apply();
  }

  root.addEventListener("click", (event) => {
    const toggle = event.target.closest("[data-ws-toggle]");
    if (toggle) set(toggle.dataset.wsToggle, !state[toggle.dataset.wsToggle]);
  });
  backdrop?.addEventListener("click", () => {
    state.sidebar = false;
    state.tutor = false;
    apply();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && MOBILE.matches && (state.sidebar || state.tutor) && !document.querySelector(".modal, .tour")) {
      state.sidebar = false;
      state.tutor = false;
      apply();
    }
  });
  const onBreakpoint = () => {
    if (!WIDE.matches && state.sidebar && state.tutor) state.sidebar = false;
    apply();
  };
  WIDE.addEventListener("change", onBreakpoint);
  MOBILE.addEventListener("change", onBreakpoint);

  apply();
  return {
    open: (panel) => set(panel, true),
    close: (panel) => set(panel, false),
    toggle: (panel) => set(panel, !state[panel]),
    isMobile: () => MOBILE.matches,
    /** Re-applies state to freshly rendered toggles (e.g. after the sidebar re-renders). */
    sync: apply,
    state: () => ({ ...state }),
    onChange: (fn) => listeners.add(fn),
  };
}
