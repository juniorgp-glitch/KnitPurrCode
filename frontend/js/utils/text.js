/** Text helpers (locale-aware). */
import { intlLocale, t } from "../i18n/index.js";

/** Lowercase, strip accents and punctuation: "¿Cómo me REGISTRO?" -> "como me registro". */
export function normalize(text) {
  return String(text ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/·/g, "")
    .replace(/[^a-z0-9@.\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function firstName(fullName) {
  return String(fullName ?? "").trim().split(/\s+/)[0] || "";
}

export function formatDate(iso, { long = false, weekday = false } = {}) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const options = long ? { day: "numeric", month: "long", year: "numeric" } : { day: "numeric", month: "short" };
  if (weekday) options.weekday = "long";
  return new Intl.DateTimeFormat(intlLocale(), options).format(date);
}

export function formatDateTime(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(intlLocale(), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(date);
}

/** "hace 2 min" style relative time for live views. */
export function timeAgo(iso) {
  const seconds = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
  const rtf = new Intl.RelativeTimeFormat(intlLocale(), { numeric: "auto" });
  if (Math.abs(seconds) < 60) return rtf.format(-seconds, "second");
  if (Math.abs(seconds) < 3600) return rtf.format(-Math.round(seconds / 60), "minute");
  if (Math.abs(seconds) < 86400) return rtf.format(-Math.round(seconds / 3600), "hour");
  return rtf.format(-Math.round(seconds / 86400), "day");
}

export function formatMonth(date) {
  const text = new Intl.DateTimeFormat(intlLocale(), { month: "long", year: "numeric" }).format(date);
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Narrow weekday names starting on Monday. */
export function weekdayNames(style = "short") {
  const base = new Date(2024, 0, 1); // a Monday
  return Array.from({ length: 7 }, (_, i) =>
    new Intl.DateTimeFormat(intlLocale(), { weekday: style }).format(new Date(base.getTime() + i * 86_400_000)),
  );
}

/** "en 3 días", "hoy", "fa 2 dies"… using Intl.RelativeTimeFormat. */
export function relativeDays(iso) {
  const target = new Date(iso);
  const today = new Date();
  target.setHours(0, 0, 0, 0);
  today.setHours(0, 0, 0, 0);
  const diff = Math.round((target - today) / 86_400_000);
  return new Intl.RelativeTimeFormat(intlLocale(), { numeric: "auto" }).format(diff, "day");
}

export function daysFromNow(iso) {
  const target = new Date(iso);
  const today = new Date();
  target.setHours(0, 0, 0, 0);
  today.setHours(0, 0, 0, 0);
  return Math.round((target - today) / 86_400_000);
}

/** Pluralised count using a locale key with { one, other } forms. */
export function plural(key, count) {
  return t(key, { count });
}
