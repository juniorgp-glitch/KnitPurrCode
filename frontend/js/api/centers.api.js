/** Layer 4 (data access): schools, institutes and academies. Demo implementation backed by mock-db. */
import { delay, getDb } from "./mock/mock-db.js";

/** Public list (without codes) used in the registration form. */
export async function listCenters() {
  await delay(80);
  return getDb().centers.map(({ code: _code, ...center }) => center);
}

export async function getCenter(id) {
  await delay(40);
  const center = getDb().centers.find((c) => c.id === id);
  return center ? { ...center } : null;
}

/** Demo-only helper so the registration page can show which codes exist. */
export async function listDemoCenterCodes() {
  await delay(40);
  return getDb().centers.map(({ name, code, type, city }) => ({ name, code, type, city }));
}
