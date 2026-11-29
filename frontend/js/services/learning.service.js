/** Layer 3: exercises, runs, submissions, progress and live sync for the solve page. */
import * as learningApi from "../api/learning.api.js";
import { loc, t } from "../i18n/index.js";

export const LEVELS = [1, 2, 3, 4, 5, 6];
export const levelKey = (level) => ["easy", "normal", "hard", "extreme", "expert", "hacker"][level - 1];
export const levelLabel = (level) => t(`difficulty.${level}`);

function localizeExercise(e) {
  return {
    ...e,
    title: loc(e.title),
    statement: loc(e.statement ?? e.summary),
    objectives: (e.objectives ?? []).map(loc),
    requirements: (e.requirements ?? []).map((r) => ({ ...r, label: loc(r.label) })),
  };
}

/** not_started | in_progress | completed from a server result row. */
export function resultStatus(result) {
  if (!result) return "not_started";
  if (result.passed) return "completed";
  return result.attempts > 0 ? "in_progress" : "not_started";
}

export async function courseExercises(course) {
  const data = await learningApi.courseExercises(course);
  return { ...data, exercises: data.exercises.map(localizeExercise) };
}

export async function getExercise(slug) {
  return localizeExercise(await learningApi.exercise(slug));
}

export const runCode = (payload) => learningApi.run(payload);
export const submitCode = (slug, code) => learningApi.submit(slug, code);
export const pushLive = (payload) => learningApi.livePush(payload);
export const leaveLive = (payload) => learningApi.liveLeave(payload);
export const reportRun = (payload) => learningApi.liveRun(payload).catch(() => null);
export const myProgress = () => learningApi.myProgress();
export const mySubmissions = (slug) => learningApi.mySubmissions(slug);
export const getSubmission = (id) => learningApi.submission(id);

/** Map exerciseSlug -> result for the signed-in student (empty if unavailable). */
export async function myResults() {
  try {
    return (await learningApi.myProgress()).results ?? {};
  } catch {
    return {};
  }
}

/** Line diff (LCS) between two code versions: [{ type: "same"|"add"|"del", text, a, b }] */
export function diffLines(oldText, newText) {
  const a = String(oldText ?? "").replace(/\n$/, "").split("\n");
  const b = String(newText ?? "").replace(/\n$/, "").split("\n");
  const n = a.length;
  const m = b.length;
  const dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  }
  const out = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      out.push({ type: "same", text: a[i], a: i + 1, b: j + 1 });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      out.push({ type: "del", text: a[i], a: i + 1 });
      i++;
    } else {
      out.push({ type: "add", text: b[j], b: j + 1 });
      j++;
    }
  }
  while (i < n) out.push({ type: "del", text: a[i], a: ++i });
  while (j < m) out.push({ type: "add", text: b[j], b: ++j });
  return out;
}
