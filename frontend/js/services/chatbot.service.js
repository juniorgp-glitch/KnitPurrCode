/**
 * Layer 3: MichiCode FAQ assistant (public pages and dashboard).
 * Rule-based keyword scoring, NOT an AI, and it says so. Keywords of all three languages
 * are matched (people mix languages); the answer is given in the active locale.
 */
import { ROUTES } from "../config/constants.js";
import { getLocale, t } from "../i18n/index.js";
import { normalize } from "../utils/text.js";
import { getCurrentUser } from "./auth.service.js";
import ca from "./faq/ca.js";
import en from "./faq/en.js";
import es from "./faq/es.js";

const BASES = { es, ca, en };
const base = () => BASES[getLocale()] ?? es;

/** Language-neutral behaviour per intent: follow-up chips, actions and mascot mood. */
const BEHAVIOUR = {
  greeting: { chips: ["what_is", "register", "tutorial"] },
  what_is: { chips: ["teacher", "register"], actions: [{ type: "tutorial", label: "tutorial" }] },
  register: { chips: ["centers", "email"], actions: [{ type: "link", label: "register", href: ROUTES.register }] },
  email: { chips: ["register", "demo"] },
  login: { chips: ["password", "demo"] },
  password: { chips: ["login", "contact"], mood: "angry" },
  centers: { chips: ["register", "classrooms"], actions: [{ type: "link", label: "register", href: ROUTES.register }] },
  tutorial: { chips: ["what_is", "classrooms"], actions: [{ type: "tutorial", label: "tutorial" }] },
  classrooms: { chips: ["teacher", "login"] },
  teacher: { chips: ["student", "classrooms"] },
  student: { chips: ["teacher", "register"] },
  michicode: { chips: ["ai", "tutorial"] },
  ai: { chips: ["what_is", "contact"] },
  download: { chips: ["register", "tutorial"], actions: [{ type: "link", label: "download", href: `${ROUTES.home}#descarga` }] },
  theme: { chips: ["language", "tutorial"] },
  language: { chips: ["what_is", "tutorial"] },
  demo: { chips: ["classrooms", "teacher"], actions: [{ type: "link", label: "login", href: ROUTES.login }] },
  price: { chips: ["demo", "register"] },
  contact: { chips: ["what_is", "tutorial"] },
  infinite_loop: { chips: ["student", "what_is"], mood: "angry" },
  thanks: { chips: ["tutorial", "classrooms"] },
  bye: { chips: [] },
};

export const STARTER_CHIPS = ["what_is", "register", "centers", "tutorial", "ai"];
const FALLBACK_CHIPS = ["register", "login", "centers", "classrooms", "contact"];

const nameSuffix = () => {
  const name = getCurrentUser()?.name?.split(" ")[0];
  return name ? (getLocale() === "en" ? ` ${name}` : `, ${name}`) : "";
};

const fill = (lines = []) => lines.map((line) => line.replace("{name}", nameSuffix()));

function chipsFor(ids) {
  return ids.map((id) => ({ id, label: base().chips[id] }));
}

function scoreIntent(id, text) {
  const padded = ` ${text} `;
  return Object.values(BASES).reduce((best, kb) => {
    const keywords = kb.intents[id]?.keywords ?? [];
    const score = keywords.reduce((sum, [raw, weight]) => {
      const phrase = normalize(raw);
      const isStem = !phrase.includes(" ") && phrase.length >= 6;
      const hit = isStem ? text.includes(phrase) : padded.includes(` ${phrase} `) || (phrase.includes(" ") && text.includes(phrase));
      return hit ? sum + weight : sum;
    }, 0);
    return Math.max(best, score);
  }, 0);
}

function linkedActions(id) {
  const user = getCurrentUser();
  if (id === "login" || id === "classrooms") {
    return user
      ? [{ type: "link", label: "classrooms", href: ROUTES.classrooms }]
      : [{ type: "link", label: "login", href: id === "classrooms" ? `${ROUTES.login}?next=${encodeURIComponent(ROUTES.classrooms)}` : ROUTES.login }];
  }
  return BEHAVIOUR[id]?.actions ?? [];
}

function build(id) {
  const entry = base().intents[id];
  const behaviour = BEHAVIOUR[id] ?? {};
  const user = getCurrentUser();
  const text = id === "login" && user ? entry.logged.map((l) => l.replace("{name}", user.name)) : fill(entry.text);
  return {
    intent: id,
    mood: behaviour.mood ?? "normal",
    text,
    list: entry.list ?? [],
    after: entry.after ?? [],
    actions: linkedActions(id),
    chips: chipsFor(behaviour.chips ?? []),
  };
}

/* Usage limit (per browser session): the landing assistant answers locally, but it is still
   rate-limited so it cannot be spammed. 12 questions per minute, 150 per session. */
const LIMIT_KEY = "kpc.faq-usage";
export function allowQuestion(now = Date.now()) {
  let stamps = [];
  try {
    stamps = JSON.parse(sessionStorage.getItem(LIMIT_KEY) ?? "[]");
  } catch {
    stamps = [];
  }
  const lastMinute = stamps.filter((s) => now - s < 60_000);
  if (lastMinute.length >= 12 || stamps.length >= 150) return false;
  stamps.push(now);
  try {
    sessionStorage.setItem(LIMIT_KEY, JSON.stringify(stamps.slice(-150)));
  } catch {
    // storage unavailable: allow
  }
  return true;
}

export function rateLimitedMessage() {
  return { intent: "rate_limited", mood: "angry", text: t("faq.rateLimited"), list: [], after: [], actions: [], chips: [] };
}

export function welcomeMessage() {
  return { intent: "welcome", mood: "normal", text: fill(base().welcome), list: [], after: [], actions: [], chips: chipsFor(STARTER_CHIPS) };
}

/** Answer from a chip (intent id) or from free text. */
export function answer({ intent, question = "" }) {
  if (intent && base().intents[intent]) return build(intent);

  const text = normalize(question);
  if (!text) return { intent: "empty", mood: "thinking", text: base().empty, list: [], after: [], actions: [], chips: chipsFor(STARTER_CHIPS) };

  const ranked = Object.keys(base().intents)
    .map((id) => ({ id, score: scoreIntent(id, text) }))
    .filter((r) => r.score >= 2)
    .sort((a, b) => b.score - a.score);

  if (!ranked.length) {
    return { intent: "fallback", mood: "sad", text: base().fallback, list: [], after: [], actions: [], chips: chipsFor(FALLBACK_CHIPS) };
  }
  return build(ranked[0].id);
}
