/** Layer 4 (data access): schools and academies. Demo implementation backed by mock-db. */
import { delay, getDb } from "./mock/mock-db.js";

/** Public list (without codes) used in the registration form. */
export async function listCenters() {
  await delay(120);
  return getDb().centers.map(({ code: _code, ...center }) => center);
}

export async function getCenter(id) {
  await delay(60);
  const center = getDb().centers.find((c) => c.id === id);
  return center ? { ...center } : null;
}

/** Demo-only helper so the login page can show which codes exist. */
export async function listDemoCenterCodes() {
  await delay(60);
  return getDb().centers.map(({ name, code }) => ({ name, code }));
}
