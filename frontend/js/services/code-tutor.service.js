/**
 * Layer 3: MichiCode programming tutor (inside the classroom workspace).
 *
 * Different from the landing FAQ assistant: it is meant for programming questions and,
 * in the next phase, will call an AI endpoint (POST /api/tutor) that guides students
 * with hints instead of giving solutions. For now ask() returns a transparent placeholder
 * so the whole interface (modes, context, history) can be built and tested.
 */
import { STORAGE_KEYS } from "../config/constants.js";
import { t } from "../i18n/index.js";
import { session } from "../utils/storage.js";

export const TUTOR_MODES = ["explain", "hint", "review"];

const key = (courseId) => `${STORAGE_KEYS.tutorChat}.${courseId}`;

export function loadConversation(courseId) {
  return session.get(key(courseId), []);
}

export function saveConversation(courseId, messages) {
  session.set(key(courseId), messages.slice(-60));
}

export function clearConversation(courseId) {
  session.remove(key(courseId));
}

/** Whether a real AI backend is connected (next phase). */
export const isConnected = () => false;

/**
 * @param {{ message: string, mode: "explain"|"hint"|"review", context?: { title: string } }} request
 * @returns {Promise<{ text: string, pending: boolean }>}
 */
export async function ask({ message, mode, context }) {
  await new Promise((resolve) => setTimeout(resolve, 700 + Math.min(message.length * 8, 700)));
  const lines = [t("tutor.placeholder.title"), t(`tutor.placeholder.${mode}`)];
  if (context) lines.push(t("tutor.placeholder.context", { title: context.title }));
  lines.push(t("tutor.placeholder.meanwhile"));
  return { text: lines.join("\n\n"), pending: true };
}
