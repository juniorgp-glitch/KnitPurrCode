/** Layer 3: teacher supervision — live sessions (Realtime) and Git-style version history. */
import { subscribe } from "../api/realtime.js";
import * as staffApi from "../api/staff.api.js";
import { loc } from "../i18n/index.js";

const ONLINE_MS = 3 * 60_000;

export async function classroomOverview(course) {
  const data = await staffApi.classroomOverview(course);
  return { ...data, exercises: data.exercises.map((e) => ({ ...e, title: loc(e.title) })) };
}

export const liveSession = (id) => staffApi.liveSession(id);
export const studentHistory = (course, student, exercise) => staffApi.studentHistory(course, student, exercise);

export const isActive = (session) => Date.now() - new Date(session.updatedAt).getTime() < ONLINE_MS;
/** In the editor right now: the student's editor sends a heartbeat every 15 s. */
const PRESENCE_MS = 45_000;
export const isOnline = (session) => Date.now() - new Date(session.updatedAt).getTime() < PRESENCE_MS;

/** Live changes of every session in a classroom (RLS: only that classroom's teacher receives them). */
export function watchClassroom(classroomId, { onSession, onStatus }) {
  return subscribe({
    table: "live_sessions",
    filter: `classroom_id=eq.${classroomId}`,
    onChange: (payload) => payload.new && onSession(payload.new),
    onStatus,
  });
}

/** New MichiCode messages of one session. */
export function watchMessages(sessionId, onMessage) {
  return subscribe({
    table: "tutor_messages",
    filter: `session_id=eq.${sessionId}`,
    onChange: (payload) => payload.new && onMessage(payload.new),
  });
}
