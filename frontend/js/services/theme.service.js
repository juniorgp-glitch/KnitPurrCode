/** Layer 3: light/dark theme with persisted preference ("light" | "dark" | "system"). */
import { STORAGE_KEYS } from "../config/constants.js";
import { local } from "../utils/storage.js";

const media = window.matchMedia("(prefers-color-scheme: dark)");
const listeners = new Set();

export function getPreference() {
  const value = local.get(STORAGE_KEYS.theme, "system");
  return ["light", "dark", "system"].includes(value) ? value : "system";
}

export function resolveTheme(preference = getPreference()) {
  if (preference === "system") return media.matches ? "dark" : "light";
  return preference;
}

export function getTheme() {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

function apply() {
  const theme = resolveTheme();
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? "#0c1316" : "#ffffff");
  listeners.forEach((fn) => fn(theme));
}

export function setPreference(preference) {
  local.set(STORAGE_KEYS.theme, preference);
  apply();
}

export function toggleTheme() {
  setPreference(getTheme() === "dark" ? "light" : "dark");
}

export function onThemeChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function initTheme() {
  apply();
  media.addEventListener("change", () => {
    if (getPreference() === "system") apply();
  });
  // Enable smooth colour transitions only after the first paint (no flash on load).
  requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.add("theme-ready")));
}
