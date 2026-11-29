/**
 * Layer 3: the teacher's chatbot. The server answers with structured facts about the class
 * (real results, submissions, live sessions, MichiCode use); this turns them into a reply in
 * the teacher's language.
 */
import * as staffApi from "../api/staff.api.js";
import { getLocale, t } from "../i18n/index.js";
import { levelLabel } from "./learning.service.js";

export const askClassAssistant = (course, question) => staffApi.askClassAssistant(course, question);

const title = (titles) => titles?.[getLocale()] ?? titles?.es ?? "";
const list = (names) => (names.length ? names.join(", ") : t("teacherBot.nobody"));

export function phrase(answer) {
  switch (answer.intent) {
    case "student": {
      const done = answer.exercises.filter((e) => e.passed);
      const lines = [t("teacherBot.student.head", { name: answer.student, done: done.length, total: answer.exercises.length })];
      answer.exercises.forEach((e) => {
        const mark = e.passed ? (e.firstTry ? "✦" : "✓") : e.attempts ? "…" : "·";
        lines.push(`${mark} ${levelLabel(e.level)} · ${title(e.title)}${e.attempts ? ` (${t("teacherBot.attempts", { count: e.attempts })})` : ""}`);
      });
      if (answer.currentExercise) lines.push("", t("teacherBot.student.now", { errors: answer.currentErrors.length }));
      lines.push(t("teacherBot.student.hints", { count: answer.hints }));
      return lines.join("\n");
    }
    case "exercise":
      return [
        t("teacherBot.exercise.head", { title: title(answer.title), level: levelLabel(answer.level) }),
        `✓ ${t("teacherBot.exercise.passed")}: ${list(answer.passed)}`,
        `… ${t("teacherBot.exercise.trying")}: ${list(answer.trying)}`,
        `· ${t("teacherBot.exercise.notStarted")}: ${list(answer.notStarted)}`,
      ].join("\n");
    case "stuck":
      if (!answer.stuck.length && !answer.erroring.length) return t("teacherBot.stuck.none");
      return [
        t("teacherBot.stuck.head"),
        ...answer.stuck.map((s) => `• ${s.student} · ${title(s.title)} (${t("teacherBot.attempts", { count: s.attempts })})`),
        ...(answer.erroring.length ? ["", t("teacherBot.stuck.live"), ...answer.erroring.map((s) => `• ${s.student} (${t("teacherBot.knots", { count: s.errors })})`)] : []),
      ].join("\n");
    case "errors":
      if (!answer.top.length) return t("teacherBot.errors.none");
      return [
        t("teacherBot.errors.head"),
        ...answer.top.map((e, i) => {
          const text = t(`diag.${e.code}`);
          return `${i + 1}. ${text.startsWith("diag.") ? e.code : text.replace(/\{[^}]+\}/g, "…")} — ${e.count}× (${e.students.join(", ")})`;
        }),
      ].join("\n");
    case "michicode":
      return [
        t("teacherBot.michi.hints"),
        ...(answer.hints.length ? answer.hints.map((h) => `• ${h.student}: ${h.count}`) : [t("teacherBot.nobody")]),
        "",
        t("teacherBot.michi.integrity"),
        ...(answer.integrity.length ? answer.integrity.map((h) => `⚠ ${h.student}: ${h.count}`) : [t("teacherBot.nobody")]),
      ].join("\n");
    case "active":
      if (!answer.sessions.length) return t("teacherBot.active.none");
      return [t("teacherBot.active.head"), ...answer.sessions.map((s) => `• ${s.studentName || "?"} · ${s.exercise}${s.errors ? ` (${t("teacherBot.knots", { count: s.errors })})` : ""}`)].join("\n");
    default:
      return [
        t("teacherBot.progress.head", { students: answer.students, submitted: answer.submittedStudents, active: answer.activeSessions }),
        ...answer.exercises.map((e) => `• ${levelLabel(e.level)} · ${title(e.title)}: ${t("teacherBot.progress.passed", { count: e.passed })}`),
        "",
        t("teacherBot.progress.tip"),
      ].join("\n");
  }
}
