/**
 * Layer 4 (data access): virtual classrooms, assignments and progress.
 * Demo implementation backed by mock-db; mirrors the classrooms/assignments/attempts tables.
 */
import { delay, getDb, MockApiError, publicUser, saveDb } from "./mock/mock-db.js";

function withDueDate(activity) {
  const due = new Date();
  due.setDate(due.getDate() + activity.dueInDays);
  due.setHours(23, 59, 0, 0);
  return { ...activity, dueAt: due.toISOString() };
}

/**
 * Every class has at least one teacher: its main teacher plus every teacher of the same school
 * (mirrors the classroom_teachers table), so any exercise a student does can be watched live.
 */
export const teachesCourse = (course, user) =>
  course.teacherId === user.id || (user.role === "teacher" && Boolean(user.centerId) && user.centerId === course.centerId);

export async function listCoursesForUser(user) {
  await delay();
  return getDb()
    .courses.filter((c) => (user.role === "teacher" ? teachesCourse(c, user) : c.studentIds.includes(user.id)))
    .map((c) => ({ ...c }));
}

export async function getCourse(courseId, user) {
  await delay(150);
  const course = getDb().courses.find((c) => c.id === courseId);
  if (!course) throw new MockApiError("classroom_not_found");
  const allowed = teachesCourse(course, user) || course.studentIds.includes(user.id);
  if (!allowed) throw new MockApiError("classroom_forbidden");
  return { ...course };
}

export async function listActivities(courseIds) {
  await delay(100);
  return getDb().activities.filter((a) => courseIds.includes(a.courseId)).map(withDueDate);
}

export async function listProgress(activityIds, studentId = null) {
  await delay(80);
  return getDb().progress.filter(
    (p) => activityIds.includes(p.activityId) && (!studentId || p.studentId === studentId),
  );
}

export async function listUsers(ids) {
  await delay(60);
  return getDb().users.filter((u) => ids.includes(u.id)).map(publicUser);
}

export async function setProgress(activityId, studentId, status) {
  await delay(200);
  const db = getDb();
  const row = db.progress.find((p) => p.activityId === activityId && p.studentId === studentId);
  const submittedAt = status === "completed" ? new Date().toISOString() : undefined;
  if (row) Object.assign(row, { status, submittedAt });
  else db.progress.push({ activityId, studentId, status, submittedAt });
  saveDb();
  return { activityId, studentId, status };
}
