/** Pure validators. Each returns a localized error message or "" when valid. */
import { PLATFORM_EMAIL_DOMAIN } from "../config/constants.js";
import { t } from "../i18n/index.js";

export function required(value, label = t("validation.thisField")) {
  return String(value ?? "").trim() ? "" : t("validation.required", { label });
}

export function fullName(value) {
  const v = String(value ?? "").trim();
  if (!v) return t("validation.nameRequired");
  if (v.length < 3) return t("validation.nameShort");
  if (!/^[\p{L}][\p{L}' .·-]+$/u.test(v)) return t("validation.nameChars");
  if (v.split(/\s+/).length < 2) return t("validation.nameSurname");
  return "";
}

export function platformEmail(value) {
  const v = String(value ?? "").trim().toLowerCase();
  if (!v) return t("validation.emailRequired");
  if (!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(v)) return t("validation.emailFormat");
  if (!v.endsWith(`@${PLATFORM_EMAIL_DOMAIN}`)) return t("validation.emailDomain", { domain: PLATFORM_EMAIL_DOMAIN });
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
  if (!v) return t("validation.passwordRequired");
  if (v.length < 8) return t("validation.passwordLength");
  if (!/[A-Za-z]/.test(v) || !/\d/.test(v)) return t("validation.passwordMix");
  return "";
}

export function matches(value, other) {
  return value === other ? "" : t("validation.passwordMatch");
}

export function centerCode(value) {
  const v = String(value ?? "").trim().toUpperCase();
  if (!v) return t("validation.codeRequired");
  if (!/^[A-Z]{4}-\d{4}$/.test(v)) return t("validation.codeFormat");
  return "";
}

export function textLength(value, { min = 0, max = Infinity, label }) {
  const v = String(value ?? "").trim();
  if (min && v.length < min) return v.length ? t("validation.minChars", { min }) : t("validation.required", { label });
  if (v.length > max) return t("validation.maxChars", { max });
  return "";
}
