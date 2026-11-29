/** Layer 4 (data access): exercises, code runs, submissions, live sync and MichiCode. */
import { apiBeacon, apiGet, apiPost } from "./http-client.js";

export const courseExercises = (course) => apiGet(`/courses/${encodeURIComponent(course)}/exercises`);
export const exercise = (slug) => apiGet(`/exercises/${encodeURIComponent(slug)}`);
export const run = ({ exercise: slug, lang, code, stdin, interactive = false }) => apiPost("/code/run", { exercise: slug, lang, code, stdin, interactive });
export const submit = (slug, code) => apiPost(`/exercises/${encodeURIComponent(slug)}/submit`, { code });
export const livePush = (payload) => apiPost("/live", payload);
export const liveLeave = (payload) => apiBeacon("/live/leave", payload);
export const liveRun = (payload) => apiPost("/live/run", payload);
export const askTutor = (payload) => apiPost("/tutor", payload);
export const tutorHistory = (slug) => apiGet(`/tutor/history?exercise=${encodeURIComponent(slug)}`);
export const myProgress = () => apiGet("/me/progress");
export const mySubmissions = (slug) => apiGet(`/me/submissions${slug ? `?exercise=${encodeURIComponent(slug)}` : ""}`);
export const submission = (id) => apiGet(`/submissions/${Number(id)}`);
export const tutorIntegrity = (payload) => apiPost("/tutor/integrity", payload);
export const tutorialRun = (payload) => apiPost("/tutorial/run", payload, { auth: false });
export const debugRun = (payload) => apiPost("/code/debug", payload);
export const parseCode = (code, lang) => apiPost("/code/parse", { code, lang });
