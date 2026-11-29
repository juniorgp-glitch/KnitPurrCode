/**
 * In-browser demo database: seeded from demo-data.js and persisted in localStorage so
 * accounts, submissions, forum posts and projects created in the demo survive a reload.
 * Replaced by Supabase in production.
 */
import { STORAGE_KEYS } from "../../config/constants.js";
import { local } from "../../utils/storage.js";
import * as seed from "./demo-data.js";

const COLLECTIONS = [
  "centers", "users", "courses", "activities", "progress", "units", "lessonsDone",
  "practice", "exams", "examAttempts", "threads", "projects",
];

function freshCopy() {
  return structuredClone(Object.fromEntries(COLLECTIONS.map((name) => [name, seed[name] ?? []])));
}

function load() {
  const stored = local.get(STORAGE_KEYS.db);
  if (!stored) return freshCopy();
  // Static catalogue (centres, courses, content) always comes from the seed so new demo
  // content appears after an update; user-generated collections are kept.
  const fresh = freshCopy();
  const userData = ["users", "progress", "lessonsDone", "examAttempts", "threads", "projects"];
  userData.forEach((name) => {
    if (!Array.isArray(stored[name])) return;
    // Keep what people created, and add demo items that appeared in a later update (by id)
    const known = new Set(stored[name].map((item) => item?.id).filter(Boolean));
    const added = fresh[name].filter((item) => item?.id && !known.has(item.id));
    fresh[name] = [...stored[name], ...added];
  });
  return fresh;
}

let db = load();

export function getDb() {
  return db;
}

export function saveDb() {
  local.set(STORAGE_KEYS.db, db);
}

export function resetDb() {
  db = freshCopy();
  saveDb();
}

/** Simulated network latency so loading states are exercised like with a real API. */
export function delay(ms = 250) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export class MockApiError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

export function publicUser(user) {
  if (!user) return null;
  const { password: _password, ...rest } = user;
  return { ...rest };
}

export function newId(prefix) {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}
