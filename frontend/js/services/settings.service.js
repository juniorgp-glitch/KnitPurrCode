/** Layer 3: per-browser user preferences. */
import { resetDb } from "../api/mock/mock-db.js";
import { STORAGE_KEYS } from "../config/constants.js";
import { local, session } from "../utils/storage.js";

const DEFAULTS = {
  chatbotGreeting: true,
  animations: true,
  yarnBall: true,
  activityReminders: true,
};

const listeners = new Set();

export function getSettings() {
  return { ...DEFAULTS, ...local.get(STORAGE_KEYS.settings, {}) };
}

export function updateSettings(patch) {
  const next = { ...getSettings(), ...patch };
  local.set(STORAGE_KEYS.settings, next);
  applySettings(next);
  listeners.forEach((fn) => fn(next));
  return next;
}

export function onSettingsChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function applySettings(settings = getSettings()) {
  document.documentElement.classList.toggle("no-motion", !settings.animations);
}

/** Restores the demo data (accounts and work created in this browser are removed). */
export function resetDemoData() {
  resetDb();
  local.remove(STORAGE_KEYS.session);
  local.remove(STORAGE_KEYS.tutorialSeen);
  local.remove(STORAGE_KEYS.workspace);
  session.remove(STORAGE_KEYS.chat);
}
