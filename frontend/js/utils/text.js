/** Text helpers. */

/** Lowercase, strip accents and punctuation: "¿Cómo me REGISTRO?" -> "como me registro". */
export function normalize(text) {
  return String(text ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9@.\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function firstName(fullName) {
  return String(fullName ?? "").trim().split(/\s+/)[0] || "";
}

const dateFormatter = new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "short" });
const longDateFormatter = new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "long", year: "numeric" });

export function formatDate(iso, { long = false } = {}) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return (long ? longDateFormatter : dateFormatter).format(date);
}

/** "dentro de 3 días", "hoy", "hace 2 días". */
export function relativeDays(iso) {
  const target = new Date(iso);
  const today = new Date();
  target.setHours(0, 0, 0, 0);
  today.setHours(0, 0, 0, 0);
  const diff = Math.round((target - today) / 86_400_000);
  if (diff === 0) return "hoy";
  if (diff === 1) return "mañana";
  if (diff === -1) return "ayer";
  return diff > 0 ? `en ${diff} días` : `hace ${-diff} días`;
}

export function pluralize(count, singular, plural = `${singular}s`) {
  return `${count} ${count === 1 ? singular : plural}`;
}
