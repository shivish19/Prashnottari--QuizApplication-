import crypto from "node:crypto";
import { db } from "../db/database.js";
import { env } from "../config/env.js";
import { sendVerificationCodeEmail } from "./emailService.js";

export const SESSION_COOKIE_NAME = "qm_session";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CODE_RE = /^\d{6}$/;
const CODE_TTL_MS = 10 * 60_000;
const MAX_CODE_ATTEMPTS = 5;

const insertUserStmt = db.prepare(
  "INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?) RETURNING id, name, email, created_at"
);
const findUserByEmailStmt = db.prepare(
  "SELECT id, name, email, password_hash, created_at FROM users WHERE email = ?"
);
const updateUserPasswordStmt = db.prepare("UPDATE users SET password_hash = ? WHERE id = ?");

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
const deleteUserSessionsStmt = db.prepare("DELETE FROM sessions WHERE user_id = ?");
const deleteExpiredSessionsStmt = db.prepare("DELETE FROM sessions WHERE expires_at <= ?");

const insertCodeStmt = db.prepare(
  "INSERT INTO verification_codes (email, purpose, code_hash, payload_json, expires_at) VALUES (?, ?, ?, ?, ?)"
);
const findCodeStmt = db.prepare(
  "SELECT id, email, purpose, code_hash, payload_json, attempts, expires_at FROM verification_codes WHERE email = ? AND purpose = ? ORDER BY id DESC LIMIT 1"
);
const incrementCodeAttemptsStmt = db.prepare(
  "UPDATE verification_codes SET attempts = attempts + 1 WHERE id = ?"
);
const deleteCodeByIdStmt = db.prepare("DELETE FROM verification_codes WHERE id = ?");
const deleteCodesByEmailPurposeStmt = db.prepare(
  "DELETE FROM verification_codes WHERE email = ? AND purpose = ?"
);
const deleteExpiredCodesStmt = db.prepare("DELETE FROM verification_codes WHERE expires_at <= ?");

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

function hashVerificationCode(purpose, email, code) {
  return hashToken(`${purpose}:${email.toLowerCase()}:${code}`);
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

function normalizeEmail(email) {
  const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
  if (!cleanEmail || cleanEmail.length > 120 || !EMAIL_RE.test(cleanEmail)) {
    throw createHttpError(400, "Please enter a valid email address.");
  }
  return cleanEmail;
}

function validatePasswordLength(password, label = "Password") {
  const cleanPassword = typeof password === "string" ? password : "";
  if (cleanPassword.length < 6 || cleanPassword.length > 128) {
    throw createHttpError(400, `${label} must be between 6 and 128 characters.`);
  }
  return cleanPassword;
}

function validateCredentials({ name, email, password }, requireName) {
  const cleanEmail = normalizeEmail(email);
  const cleanPassword = typeof password === "string" ? password : "";

  if (requireName) {
    const cleanName = typeof name === "string" ? name.trim() : "";
    if (cleanName.length < 2 || cleanName.length > 60) {
      throw createHttpError(400, "Name must be between 2 and 60 characters.");
    }
    return { name: cleanName, email: cleanEmail, password: validatePasswordLength(cleanPassword) };
  }

  if (!cleanPassword) {
    throw createHttpError(400, "Email and password are required.");
  }
  return { email: cleanEmail, password: cleanPassword };
}

async function issueVerificationCode({ email, purpose, name, payload = null, message }) {
  const nowIso = new Date().toISOString();
  deleteExpiredCodesStmt.run(nowIso);
  deleteCodesByEmailPurposeStmt.run(email, purpose);

  const code = String(crypto.randomInt(100000, 1000000));
  const expiresAt = new Date(Date.now() + CODE_TTL_MS).toISOString();
  const payloadJson = payload ? JSON.stringify(payload) : null;

  insertCodeStmt.run(email, purpose, hashVerificationCode(purpose, email, code), payloadJson, expiresAt);

  try {
    const delivery = await sendVerificationCodeEmail({ to: email, name, code, purpose });
    return {
      requiresVerification: true,
      email,
      message,
      ...(delivery.devCode ? { devCode: delivery.devCode } : {}),
    };
  } catch (err) {
    deleteCodesByEmailPurposeStmt.run(email, purpose);
    throw err;
  }
}

function verifyCodeRecord({ email, purpose, code }) {
  const cleanEmail = normalizeEmail(email);
  const cleanCode = typeof code === "string" ? code.trim() : "";
  if (!CODE_RE.test(cleanCode)) {
    throw createHttpError(400, "Please enter the 6-digit verification code.");
  }

  const record = findCodeStmt.get(cleanEmail, purpose);
  if (!record) {
    throw createHttpError(400, "No active verification code found. Please request a new code.");
  }

  if (record.expires_at <= new Date().toISOString()) {
    deleteCodeByIdStmt.run(record.id);
    throw createHttpError(400, "Verification code has expired. Please request a new code.");
  }

  const expectedBuf = Buffer.from(record.code_hash, "hex");
  const actualBuf = Buffer.from(hashVerificationCode(purpose, cleanEmail, cleanCode), "hex");
  const matches = expectedBuf.length === actualBuf.length && crypto.timingSafeEqual(actualBuf, expectedBuf);

  if (!matches) {
    if (record.attempts + 1 >= MAX_CODE_ATTEMPTS) {
      deleteCodeByIdStmt.run(record.id);
      throw createHttpError(429, "Too many incorrect attempts. Please request a new code.");
    }
    incrementCodeAttemptsStmt.run(record.id);
    throw createHttpError(400, "Invalid verification code. Please try again.");
  }

  return { record, email: cleanEmail };
}

/** Validate registration details and email a 6-digit verification code. */
export async function requestRegistrationCode(input) {
  const { name, email, password } = validateCredentials(input || {}, true);
  if (findUserByEmailStmt.get(email)) {
    throw createHttpError(409, "An account with this email already exists.");
  }

  return issueVerificationCode({
    email,
    purpose: "register",
    name,
    payload: { name, passwordHash: hashPassword(password) },
    message: "Verification code sent to your email.",
  });
}

/** Confirm the registration verification code, create the account, and open a session. */
export function verifyRegistrationCode(input) {
  const { email, code } = input || {};
  const { record, email: cleanEmail } = verifyCodeRecord({ email, purpose: "register", code });

  let pending;
  try {
    pending = JSON.parse(record.payload_json || "{}");
  } catch {
    pending = {};
  }
  if (!pending.name || !pending.passwordHash) {
    deleteCodeByIdStmt.run(record.id);
    throw createHttpError(400, "Registration session expired. Please submit your details again.");
  }

  if (findUserByEmailStmt.get(cleanEmail)) {
    deleteCodeByIdStmt.run(record.id);
    throw createHttpError(409, "An account with this email already exists.");
  }

  const userRow = insertUserStmt.get(pending.name, cleanEmail, pending.passwordHash);
  deleteCodeByIdStmt.run(record.id);
  const session = createSession(userRow.id);
  return { user: formatUser(userRow), ...session };
}

/** Verify credentials and email a 6-digit sign-in verification code. */
export async function requestLoginCode(input) {
  const { email, password } = validateCredentials(input || {}, false);
  const userRow = findUserByEmailStmt.get(email);
  if (!userRow) {
    throw createHttpError(404, "Account does not exist with this email. Please create an account first.");
  }
  if (!verifyPassword(password, userRow.password_hash)) {
    throw createHttpError(401, "Incorrect password. Please try again.");
  }

  return issueVerificationCode({
    email: userRow.email,
    purpose: "login",
    name: userRow.name,
    payload: { userId: userRow.id },
    message: "Verification code sent to your email.",
  });
}

/** Confirm the login verification code and open an authenticated session. */
export function verifyLoginCode(input) {
  const { email, code } = input || {};
  const { record, email: cleanEmail } = verifyCodeRecord({ email, purpose: "login", code });

  const userRow = findUserByEmailStmt.get(cleanEmail);
  if (!userRow) {
    deleteCodeByIdStmt.run(record.id);
    throw createHttpError(404, "Account does not exist with this email. Please create an account first.");
  }

  deleteCodeByIdStmt.run(record.id);
  const session = createSession(userRow.id);
  return { user: formatUser(userRow), ...session };
}

/** Send a 6-digit password recovery code to an existing account's email. */
export async function requestPasswordResetCode(input) {
  const cleanEmail = normalizeEmail(input?.email);
  const userRow = findUserByEmailStmt.get(cleanEmail);
  if (!userRow) {
    throw createHttpError(404, "No account found with that email address.");
  }

  return issueVerificationCode({
    email: userRow.email,
    purpose: "reset",
    name: userRow.name,
    payload: { userId: userRow.id },
    message: "Recovery code sent to your email.",
  });
}

/** Verify the recovery code, update the user's password, and revoke active sessions. */
export function resetPasswordWithCode(input) {
  const { email, code, newPassword } = input || {};
  const cleanPassword = validatePasswordLength(newPassword, "New password");
  const { record, email: cleanEmail } = verifyCodeRecord({ email, purpose: "reset", code });

  const userRow = findUserByEmailStmt.get(cleanEmail);
  if (!userRow) {
    deleteCodeByIdStmt.run(record.id);
    throw createHttpError(404, "No account found with that email address.");
  }

  updateUserPasswordStmt.run(hashPassword(cleanPassword), userRow.id);
  deleteUserSessionsStmt.run(userRow.id);
  deleteCodeByIdStmt.run(record.id);

  return { ok: true, message: "Password updated successfully. You can now sign in." };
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
