/** Layer 3: course content, practice, exam practice, forum and projects view models. */
import * as api from "../api/coursework.api.js";
import { badges } from "../api/auth.api.js";
import { listUsers } from "../api/classrooms.api.js";
import { loc } from "../i18n/index.js";
import { localizeBlocks } from "./classroom.service.js";

/* Course content */
export async function getContent(courseId, user) {
  const [units, done] = await Promise.all([api.listUnits(courseId), api.listLessonsDone(user.id)]);
  const doneSet = new Set(done);
  return units.map((unit) => {
    const lessons = unit.lessons.map((l) => ({ ...l, title: loc(l.title), done: doneSet.has(l.id) }));
    return { ...unit, title: loc(unit.title), lessons, doneCount: lessons.filter((l) => l.done).length };
  });
}

export const setLessonDone = (lessonId, user, done) => api.setLessonDone(lessonId, user.id, done);

/* Practice */
export async function getPractice(courseId) {
  return (await api.listPractice(courseId)).map((p) => ({
    ...p,
    title: loc(p.title),
    concept: loc(p.concept),
    description: loc(p.description),
    blocks: localizeBlocks(p.blocks),
  }));
}

/* Exam practice */
export async function getExams(courseId, user, students = []) {
  const exams = await api.listExams(courseId);
  const attempts = await api.listExamAttempts(exams.map((e) => e.id));
  return exams.map((exam) => {
    const examAttempts = attempts.filter((a) => a.examId === exam.id);
    const mine = examAttempts.find((a) => a.userId === user.id) ?? null;
    const classAttempts = examAttempts.filter((a) => students.some((s) => s.id === a.userId));
    const average = classAttempts.length
      ? Math.round((classAttempts.reduce((s, a) => s + a.score / a.total, 0) / classAttempts.length) * 100)
      : null;
    return {
      ...exam,
      title: loc(exam.title),
      description: loc(exam.description),
      questions: exam.questions.map((q) => ({
        ...q,
        prompt: loc(q.prompt),
        options: q.options.map(loc),
        explanation: loc(q.explanation),
        blocks: q.blocks ? localizeBlocks(q.blocks) : null,
      })),
      mine,
      attemptsCount: classAttempts.length,
      average,
    };
  });
}

export const saveExamAttempt = (examId, user, score, total) => api.saveExamAttempt(examId, user.id, score, total);

/* Forum */
export async function getThreads(courseId) {
  const threads = await api.listThreads(courseId);
  const authorIds = [...new Set(threads.flatMap((t) => [t.authorId, ...t.replies.map((r) => r.authorId)]))];
  const authors = new Map((await listUsers(authorIds)).map((u) => [u.id, u]));
  // Recognition colours chosen by each author (from the server; optional)
  try {
    const chosen = await badges(authorIds);
    authors.forEach((person, id) => authors.set(id, { ...person, badge: chosen[id] ?? "none" }));
  } catch {
    // names keep their default colour
  }
  return threads
    .map((thread) => ({
      ...thread,
      title: loc(thread.title),
      body: loc(thread.body),
      author: authors.get(thread.authorId),
      replies: thread.replies.map((r) => ({ ...r, body: loc(r.body), author: authors.get(r.authorId) })),
    }))
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || a.daysAgo - b.daysAgo);
}

export const createThread = (courseId, user, data) => api.createThread(courseId, user.id, data);
export const addReply = (threadId, user, body) => api.addReply(threadId, user.id, body);
export const setPinned = (threadId, pinned) => api.setPinned(threadId, pinned);

/* Projects */
export async function getProjects(courseId) {
  const projects = await api.listProjects(courseId);
  const owners = new Map((await listUsers([...new Set(projects.map((p) => p.ownerId))])).map((u) => [u.id, u]));
  return projects.map((p) => ({ ...p, title: loc(p.title), description: loc(p.description), owner: owners.get(p.ownerId) }));
}

export const createProject = (courseId, user, data) => api.createProject(courseId, user.id, data);
export const updateProject = (projectId, user, data) => api.updateProject(projectId, user.id, data);
export const deleteProject = (projectId, user) => api.deleteProject(projectId, user.id);

export async function getProject(projectId) {
  const p = await api.getProject(projectId);
  return { ...p, title: loc(p.title), description: loc(p.description) };
}

export const saveProjectCode = (projectId, user, code) => api.updateProject(projectId, user.id, { code });
