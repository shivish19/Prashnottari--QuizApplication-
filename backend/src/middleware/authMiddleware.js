import { SESSION_COOKIE_NAME, getUserBySessionToken } from "../services/authService.js";

function parseCookies(header) {
  const cookies = {};
  if (!header || typeof header !== "string") return cookies;

  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      try {
        cookies[key] = decodeURIComponent(val);
      } catch {
        cookies[key] = val;
      }
    }
  }
  return cookies;
}

/** Extract a session token from the HTTP-only cookie or Authorization header. */
export function extractSessionToken(req) {
  const cookies = parseCookies(req.headers.cookie);
  if (cookies[SESSION_COOKIE_NAME]) return cookies[SESSION_COOKIE_NAME];

  const auth = req.headers.authorization;
  if (typeof auth === "string" && auth.startsWith("Bearer ")) {
    return auth.slice(7).trim();
  }
  return null;
}

/** Require a valid authenticated user session on protected routes. */
export function requireAuth(req, res, next) {
  const token = extractSessionToken(req);
  const user = getUserBySessionToken(token);
  if (!user) {
    return res.status(401).json({ error: "Authentication required. Please log in." });
  }

  req.user = user;
  req.sessionToken = token;
  next();
}
