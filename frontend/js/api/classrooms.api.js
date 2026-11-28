/**
 * Layer 4 (data access): virtual classrooms, activities and progress.
 * Demo implementation backed by mock-db; mirrors the classrooms/assignments/attempts tables.
 */
import { delay, getDb, MockApiError, publicUser, saveDb } from "./mock/mock-db.js";

function withDueDate(activity) {
  const due = new Date();
  due.setDate(due.getDate() + activity.dueInDays);
  due.setHours(23, 59, 0, 0);
  return { ...activity, dueAt: due.toISOString() };
}

export async function listCoursesForUser(user) {
  await delay();
  const db = getDb();
  return db.courses
    .filter((c) => (user.role === "teacher" ? c.teacherId === user.id : c.studentIds.includes(user.id)))
    .map((c) => ({ ...c }));
}

export async function getCourse(courseId, user) {
  await delay();
  const db = getDb();
  const course = db.courses.find((c) => c.id === courseId);
  if (!course) throw new MockApiError("not_found", "Esta aula no existe.");

  const allowed = course.teacherId === user.id || course.studentIds.includes(user.id);
  if (!allowed) throw new MockApiError("forbidden", "No tienes acceso a esta aula.");

  return { ...course };
}

export async function listActivities(courseIds) {
  await delay(150);
  return getDb()
    .activities.filter((a) => courseIds.includes(a.courseId))
    .map(withDueDate);
}

export async function listProgress(activityIds, studentId = null) {
  await delay(120);
  return getDb().progress.filter(
    (p) => activityIds.includes(p.activityId) && (!studentId || p.studentId === studentId),
  );
}

export async function listUsers(ids) {
  await delay(100);
  return getDb().users.filter((u) => ids.includes(u.id)).map(publicUser);
}

/** Student marks an activity as started (later: created by the block editor). */
export async function setProgress(activityId, studentId, status) {
  await delay(250);
  const db = getDb();
  const row = db.progress.find((p) => p.activityId === activityId && p.studentId === studentId);
  if (row) row.status = status;
  else db.progress.push({ activityId, studentId, status });
  saveDb();
  return { activityId, studentId, status };
}
