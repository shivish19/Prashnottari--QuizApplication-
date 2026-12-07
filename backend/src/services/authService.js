import crypto from "node:crypto";
import { db } from "../db/database.js";
import { env } from "../config/env.js";

export const SESSION_COOKIE_NAME = "qm_session";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const insertUserStmt = db.prepare(
  "INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?) RETURNING id, name, email, created_at"
);
const findUserByEmailStmt = db.prepare(
  "SELECT id, name, email, password_hash, created_at FROM users WHERE email = ?"
);
const insertSessionStmt = db.prepare(
  "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)"
);
const findSessionUserStmt = db.prepare(`
  SELECT u.id, u.name, u.email, u.created_at, s.expires_at
  FROM sessions s
  JOIN users u ON u.id = s.user_id
  WHERE s.token_hash = ?
`);
const deleteSessionStmt = db.prepare("DELETE FROM sessions WHERE token_hash = ?");
const deleteExpiredSessionsStmt = db.prepare("DELETE FROM sessions WHERE expires_at <= ?");

function createHttpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  const [salt, expectedHex] = String(storedHash).split(":");
  if (!salt || !expectedHex) return false;

  const expected = Buffer.from(expectedHex, "hex");
  const actual = crypto.scryptSync(password, salt, expected.length);
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

function formatUser(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    createdAt: row.created_at,
  };
}

function createSession(userId) {
  const nowIso = new Date().toISOString();
  deleteExpiredSessionsStmt.run(nowIso);

  const token = crypto.randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + env.sessionTtlDays * 86_400_000).toISOString();
  insertSessionStmt.run(hashToken(token), userId, expiresAt);
  return { token, expiresAt };
}

function validateCredentials({ name, email, password }, requireName) {
  const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
  const cleanPassword = typeof password === "string" ? password : "";

  if (requireName) {
    const cleanName = typeof name === "string" ? name.trim() : "";
    if (cleanName.length < 2 || cleanName.length > 60) {
      throw createHttpError(400, "Name must be between 2 and 60 characters.");
    }
    if (!cleanEmail || cleanEmail.length > 120 || !EMAIL_RE.test(cleanEmail)) {
      throw createHttpError(400, "Please enter a valid email address.");
    }
    if (cleanPassword.length < 6 || cleanPassword.length > 128) {
      throw createHttpError(400, "Password must be between 6 and 128 characters.");
    }
    return { name: cleanName, email: cleanEmail, password: cleanPassword };
  }

  if (!cleanEmail || !cleanPassword) {
    throw createHttpError(400, "Email and password are required.");
  }
  return { email: cleanEmail, password: cleanPassword };
}

/** Register a new user account and open an authenticated session. */
export function registerUser(input) {
  const { name, email, password } = validateCredentials(input || {}, true);
  if (findUserByEmailStmt.get(email)) {
    throw createHttpError(409, "An account with this email already exists.");
  }

  const userRow = insertUserStmt.get(name, email, hashPassword(password));
  const session = createSession(userRow.id);
  return { user: formatUser(userRow), ...session };
}

/** Verify credentials and open an authenticated session. */
export function loginUser(input) {
  const { email, password } = validateCredentials(input || {}, false);
  const userRow = findUserByEmailStmt.get(email);
  if (!userRow || !verifyPassword(password, userRow.password_hash)) {
    throw createHttpError(401, "Invalid email or password.");
  }

  const session = createSession(userRow.id);
  return { user: formatUser(userRow), ...session };
}

/** Resolve the authenticated user for a session token, or null if invalid/expired. */
export function getUserBySessionToken(token) {
  if (!token || typeof token !== "string") return null;

  const tokenHash = hashToken(token);
  const row = findSessionUserStmt.get(tokenHash);
  if (!row) return null;

  if (row.expires_at <= new Date().toISOString()) {
    deleteSessionStmt.run(tokenHash);
    return null;
  }

  return formatUser(row);
}

/** Revoke an active session token. */
export function revokeSession(token) {
  if (!token || typeof token !== "string") return;
  deleteSessionStmt.run(hashToken(token));
}
