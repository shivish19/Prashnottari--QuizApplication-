import { env } from "../config/env.js";
import { extractSessionToken } from "../middleware/authMiddleware.js";
import {
  SESSION_COOKIE_NAME,
  requestLoginCode,
  requestPasswordResetCode,
  requestRegistrationCode,
  resetPasswordWithCode,
  revokeSession,
  verifyLoginCode,
  verifyRegistrationCode,
} from "../services/authService.js";

function cookieOptions(expiresAt) {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: env.isProd,
    path: "/",
    ...(expiresAt ? { expires: new Date(expiresAt) } : {}),
  };
}

export async function register(req, res, next) {
  try {
    const result = await requestRegistrationCode(req.body);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export function verifyRegister(req, res, next) {
  try {
    const { user, token, expiresAt } = verifyRegistrationCode(req.body);
    res.cookie(SESSION_COOKIE_NAME, token, cookieOptions(expiresAt));
    res.status(201).json({ user });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const result = await requestLoginCode(req.body);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export function verifyLogin(req, res, next) {
  try {
    const { user, token, expiresAt } = verifyLoginCode(req.body);
    res.cookie(SESSION_COOKIE_NAME, token, cookieOptions(expiresAt));
    res.json({ user });
  } catch (err) {
    next(err);
  }
}

export async function forgotPassword(req, res, next) {
  try {
    const result = await requestPasswordResetCode(req.body);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export function resetPassword(req, res, next) {
  try {
    const result = resetPasswordWithCode(req.body);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

export function logout(req, res) {
  revokeSession(extractSessionToken(req));
  res.clearCookie(SESSION_COOKIE_NAME, cookieOptions());
  res.json({ ok: true });
}

export function me(req, res) {
  res.json({ user: req.user });
}
