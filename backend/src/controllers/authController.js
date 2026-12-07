import { env } from "../config/env.js";
import { extractSessionToken } from "../middleware/authMiddleware.js";
import { SESSION_COOKIE_NAME, loginUser, registerUser, revokeSession } from "../services/authService.js";

function cookieOptions(expiresAt) {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: env.isProd,
    path: "/",
    ...(expiresAt ? { expires: new Date(expiresAt) } : {}),
  };
}

export function register(req, res, next) {
  try {
    const { user, token, expiresAt } = registerUser(req.body);
    res.cookie(SESSION_COOKIE_NAME, token, cookieOptions(expiresAt));
    res.status(201).json({ user });
  } catch (err) {
    next(err);
  }
}

export function login(req, res, next) {
  try {
    const { user, token, expiresAt } = loginUser(req.body);
    res.cookie(SESSION_COOKIE_NAME, token, cookieOptions(expiresAt));
    res.json({ user });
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
