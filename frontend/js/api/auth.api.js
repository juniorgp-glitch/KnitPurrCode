/**
 * Layer 4 (data access): authentication.
 * Demo implementation backed by mock-db. The function signatures are the contract the
 * real backend (Supabase Auth + /api) will implement.
 */
import { delay, getDb, MockApiError, publicUser, saveDb } from "./mock/mock-db.js";

export async function login(email, password) {
  await delay();
  const user = getDb().users.find((u) => u.email === email.trim().toLowerCase());
  if (!user || user.password !== password) {
    throw new MockApiError("invalid_credentials", "El correo o la contraseña no son correctos.");
  }
  return publicUser(user);
}

export async function register({ name, email, password, role, centerId, centerCode }) {
  await delay(500);
  const db = getDb();
  const normalizedEmail = email.trim().toLowerCase();

  if (db.users.some((u) => u.email === normalizedEmail)) {
    throw new MockApiError("email_taken", "Ya existe una cuenta con este correo.");
  }

  const center = db.centers.find((c) => c.id === centerId);
  if (!center) throw new MockApiError("center_not_found", "El centro seleccionado no existe.");
  if (center.code !== centerCode.trim().toUpperCase()) {
    throw new MockApiError("center_code_mismatch", "El código no corresponde al centro seleccionado.");
  }

  const user = {
    id: `u-${crypto.randomUUID()}`,
    name: name.trim(),
    email: normalizedEmail,
    password,
    role,
    centerId,
    bio: "",
    joinedAt: new Date().toISOString(),
  };
  db.users.push(user);
  saveDb();
  return publicUser(user);
}

export async function getUser(id) {
  await delay(80);
  return publicUser(getDb().users.find((u) => u.id === id));
}

export async function updateUser(id, patch) {
  await delay(300);
  const user = getDb().users.find((u) => u.id === id);
  if (!user) throw new MockApiError("not_found", "Usuario no encontrado.");
  const allowed = ["name", "bio"];
  allowed.forEach((key) => {
    if (key in patch) user[key] = String(patch[key]).trim();
  });
  saveDb();
  return publicUser(user);
}
