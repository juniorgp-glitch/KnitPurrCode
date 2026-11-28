/** Pure validators. Each returns an error message (string) or "" when valid. */
import { PLATFORM_EMAIL_DOMAIN } from "../config/constants.js";

export function required(value, label = "Este campo") {
  return String(value ?? "").trim() ? "" : `${label} es obligatorio.`;
}

export function fullName(value) {
  const v = String(value ?? "").trim();
  if (!v) return "Escribe tu nombre y apellidos.";
  if (v.length < 3) return "El nombre es demasiado corto.";
  if (!/^[\p{L}][\p{L}' .-]+$/u.test(v)) return "Usa solo letras, espacios y guiones.";
  if (v.split(/\s+/).length < 2) return "Añade al menos un apellido.";
  return "";
}

export function platformEmail(value) {
  const v = String(value ?? "").trim().toLowerCase();
  if (!v) return "Escribe tu correo de la plataforma.";
  if (!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(v)) return "El formato del correo no es válido.";
  if (!v.endsWith(`@${PLATFORM_EMAIL_DOMAIN}`)) return `Debe ser un correo @${PLATFORM_EMAIL_DOMAIN}.`;
  return "";
}

/** Score 0-4 used by the strength meter. */
export function passwordScore(value) {
  const v = String(value ?? "");
  let score = 0;
  if (v.length >= 8) score++;
  if (/[a-z]/.test(v) && /[A-Z]/.test(v)) score++;
  if (/\d/.test(v)) score++;
  if (/[^A-Za-z0-9]/.test(v) || v.length >= 12) score++;
  return v ? Math.max(score, 1) : 0;
}

export function password(value) {
  const v = String(value ?? "");
  if (!v) return "Escribe una contraseña.";
  if (v.length < 8) return "Mínimo 8 caracteres.";
  if (!/[A-Za-z]/.test(v) || !/\d/.test(v)) return "Combina letras y números.";
  return "";
}

export function matches(value, other, message = "Las contraseñas no coinciden.") {
  return value === other ? "" : message;
}

export function centerCode(value) {
  const v = String(value ?? "").trim().toUpperCase();
  if (!v) return "Escribe el código que te ha dado tu centro.";
  if (!/^[A-Z]{4}-\d{4}$/.test(v)) return "Formato: 4 letras, guion y 4 números (p. ej. TEIX-2041).";
  return "";
}
