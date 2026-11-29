/**
 * Internationalisation (es / ca / en).
 *
 * - t("nav.login") looks a key up in the active locale (falls back to Spanish).
 * - Values can be strings with {placeholders}, plural objects { one, other } or functions.
 * - loc({ es, ca, en }) picks the localized variant of a content field (demo data).
 * - translateDom() fills static HTML marked with data-i18n / data-i18n-html / data-i18n-attr.
 * Changing the language reloads the page so every part of the UI is rendered in it.
 */
import { STORAGE_KEYS } from "../config/constants.js";
import { local } from "../utils/storage.js";
import ca from "./locales/ca.js";
import en from "./locales/en.js";
import caEditor from "./locales/editor/ca.js";
import enEditor from "./locales/editor/en.js";
import esEditor from "./locales/editor/es.js";
import es from "./locales/es.js";
import caPlatform from "./locales/platform/ca.js";
import enPlatform from "./locales/platform/en.js";
import esPlatform from "./locales/platform/es.js";
import caPhase4 from "./locales/phase4/ca.js";
import enPhase4 from "./locales/phase4/en.js";
import esPhase4 from "./locales/phase4/es.js";

/** Deep merge: later dictionaries add keys to (or override) namespaces of earlier ones. */
function merge(...dicts) {
  const out = {};
  dicts.forEach((dict) => {
    Object.entries(dict).forEach(([key, value]) => {
      const isObject = value && typeof value === "object" && !Array.isArray(value) && !("one" in value && "other" in value);
      out[key] = isObject && out[key] && typeof out[key] === "object" ? merge(out[key], value) : value;
    });
  });
  return out;
}

// Each locale = general UI strings + editor / compiler / runtime messages + platform features
const DICTIONARIES = {
  es: merge(es, esEditor, esPlatform, esPhase4),
  ca: merge(ca, caEditor, caPlatform, caPhase4),
  en: merge(en, enEditor, enPlatform, enPhase4),
};

export const LOCALES = [
  { code: "es", label: "Español", short: "ES" },
  { code: "ca", label: "Català", short: "CA" },
  { code: "en", label: "English", short: "EN" },
];

const INTL = { es: "es-ES", ca: "ca-ES", en: "en-GB" };
const DEFAULT_LOCALE = "es";

function detect() {
  const saved = local.get(STORAGE_KEYS.locale);
  if (saved && DICTIONARIES[saved]) return saved;
  for (const lang of navigator.languages ?? [navigator.language]) {
    const code = String(lang).slice(0, 2).toLowerCase();
    if (DICTIONARIES[code]) return code;
  }
  return DEFAULT_LOCALE;
}

let current = detect();
document.documentElement.lang = current;

export const getLocale = () => current;
export const intlLocale = () => INTL[current];

export function setLocale(code) {
  if (!DICTIONARIES[code] || code === current) return;
  local.set(STORAGE_KEYS.locale, code);
  location.reload();
}

function lookup(dict, key) {
  return key.split(".").reduce((node, part) => (node == null ? undefined : node[part]), dict);
}

function interpolate(text, params) {
  return text.replace(/\{(\w+)\}/g, (match, name) => (name in params ? String(params[name]) : match));
}

const warned = new Set();

/** Translate a key. `params.count` selects plural forms ({ one, other }). */
export function t(key, params = {}) {
  let value = lookup(DICTIONARIES[current], key);
  if (value === undefined) value = lookup(DICTIONARIES[DEFAULT_LOCALE], key);
  if (value === undefined) {
    if (!warned.has(key)) {
      warned.add(key);
      console.warn(`[i18n] Missing key "${key}" (${current})`);
    }
    return key;
  }
  if (typeof value === "function") return value(params);
  if (value && typeof value === "object" && "other" in value) {
    value = params.count === 1 && value.one !== undefined ? value.one : value.other;
  }
  return typeof value === "string" ? interpolate(value, params) : value;
}

/** Returns a localized list/object (e.g. arrays of FAQ entries) without interpolation. */
export function tRaw(key) {
  return lookup(DICTIONARIES[current], key) ?? lookup(DICTIONARIES[DEFAULT_LOCALE], key);
}

/** Pick the right language from a { es, ca, en } content field; plain strings pass through. */
export function loc(value) {
  if (value && typeof value === "object" && !Array.isArray(value) && ("es" in value || "en" in value)) {
    return value[current] ?? value[DEFAULT_LOCALE] ?? "";
  }
  return value;
}

/** Translate static markup: data-i18n (text), data-i18n-html (trusted locale markup), data-i18n-attr. */
export function translateDom(root = document) {
  root.querySelectorAll("[data-i18n]").forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });
  root.querySelectorAll("[data-i18n-html]").forEach((el) => {
    el.innerHTML = t(el.dataset.i18nHtml);
  });
  root.querySelectorAll("[data-i18n-attr]").forEach((el) => {
    el.dataset.i18nAttr.split("|").forEach((pair) => {
      const [attr, key] = pair.split(":").map((s) => s.trim());
      if (attr && key) el.setAttribute(attr, t(key));
    });
  });
  if (root === document) {
    const titleKey = document.documentElement.dataset.titleKey;
    if (titleKey) document.title = t(titleKey);
    const descKey = document.documentElement.dataset.descriptionKey;
    if (descKey) document.querySelector('meta[name="description"]')?.setAttribute("content", t(descKey));
  }
}
