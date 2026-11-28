/**
 * Layer 4 (data access): course content, practice, exam practice, forum and projects.
 * Demo implementation backed by mock-db. Each function maps to a future REST endpoint.
 */
import { delay, getDb, MockApiError, newId, saveDb } from "./mock/mock-db.js";

/* Course content */
export async function listUnits(courseId) {
  await delay(120);
  return structuredClone(getDb().units.filter((u) => u.courseId === courseId));
}

export async function listLessonsDone(userId) {
  await delay(40);
  return getDb().lessonsDone.filter((l) => l.userId === userId).map((l) => l.lessonId);
}

export async function setLessonDone(lessonId, userId, done) {
  await delay(120);
  const db = getDb();
  db.lessonsDone = db.lessonsDone.filter((l) => !(l.lessonId === lessonId && l.userId === userId));
  if (done) db.lessonsDone.push({ lessonId, userId });
  saveDb();
  return done;
}

/* Practice */
export async function listPractice(courseId) {
  await delay(120);
  return structuredClone(getDb().practice.filter((p) => p.courseId === courseId));
}

/* Exam practice */
export async function listExams(courseId) {
  await delay(120);
  return structuredClone(getDb().exams.filter((e) => e.courseId === courseId));
}

export async function listExamAttempts(examIds) {
  await delay(60);
  return getDb().examAttempts.filter((a) => examIds.includes(a.examId));
}

export async function saveExamAttempt(examId, userId, score, total) {
  await delay(150);
  const db = getDb();
  db.examAttempts = db.examAttempts.filter((a) => !(a.examId === examId && a.userId === userId));
  db.examAttempts.push({ examId, userId, score, total, at: new Date().toISOString() });
  saveDb();
}

/* Forum */
export async function listThreads(courseId) {
  await delay(120);
  return structuredClone(getDb().threads.filter((t) => t.courseId === courseId));
}

export async function createThread(courseId, authorId, { title, body }) {
  await delay(200);
  const thread = { id: newId("t"), courseId, authorId, title, body, daysAgo: 0, pinned: false, replies: [], createdAt: new Date().toISOString() };
  getDb().threads.unshift(thread);
  saveDb();
  return structuredClone(thread);
}

export async function addReply(threadId, authorId, body) {
  await delay(150);
  const thread = getDb().threads.find((t) => t.id === threadId);
  if (!thread) throw new MockApiError("not_found");
  thread.replies.push({ authorId, body, daysAgo: 0 });
  saveDb();
  return structuredClone(thread);
}

export async function setPinned(threadId, pinned) {
  await delay(120);
  const thread = getDb().threads.find((t) => t.id === threadId);
  if (!thread) throw new MockApiError("not_found");
  thread.pinned = pinned;
  saveDb();
  return structuredClone(thread);
}

/* Projects */
export async function listProjects(courseId) {
  await delay(120);
  return structuredClone(getDb().projects.filter((p) => p.courseId === courseId));
}

export async function createProject(courseId, ownerId, { title, description, color }) {
  await delay(200);
  const project = { id: newId("pr"), courseId, ownerId, title, description, color, updatedDaysAgo: 0 };
  getDb().projects.unshift(project);
  saveDb();
  return structuredClone(project);
}

export async function updateProject(projectId, ownerId, patch) {
  await delay(150);
  const project = getDb().projects.find((p) => p.id === projectId && p.ownerId === ownerId);
  if (!project) throw new MockApiError("not_found");
  ["title", "description", "color", "code"].forEach((k) => {
    if (k in patch) project[k] = patch[k];
  });
  project.updatedDaysAgo = 0;
  saveDb();
  return structuredClone(project);
}

export async function getProject(projectId) {
  await delay(80);
  const project = getDb().projects.find((p) => p.id === projectId);
  if (!project) throw new MockApiError("not_found");
  return structuredClone(project);
}

export async function deleteProject(projectId, ownerId) {
  await delay(150);
  const db = getDb();
  db.projects = db.projects.filter((p) => !(p.id === projectId && p.ownerId === ownerId));
  saveDb();
}
