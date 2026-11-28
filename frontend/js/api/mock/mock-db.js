/**
 * In-browser demo database: seeded from demo-data.js and persisted in localStorage so
 * accounts created in the demo survive a reload. Replaced by Supabase in production.
 */
import { STORAGE_KEYS } from "../../config/constants.js";
import { local } from "../../utils/storage.js";
import * as seed from "./demo-data.js";

function freshCopy() {
  return structuredClone({
    centers: seed.centers,
    users: seed.users,
    courses: seed.courses,
    activities: seed.activities,
    progress: seed.progress,
  });
}

let db = local.get(STORAGE_KEYS.db) ?? freshCopy();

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
export function delay(ms = 350) {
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
