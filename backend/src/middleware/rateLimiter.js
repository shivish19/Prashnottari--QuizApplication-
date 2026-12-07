const hits = new Map();

/** Create an in-memory per-IP rate limiter middleware. */
export function createRateLimiter({ windowMs = 60_000, max = 20, message = "Too many requests. Please wait a minute." } = {}) {
  return (req, res, next) => {
    const now = Date.now();
    const recent = (hits.get(req.ip) || []).filter((t) => now - t < windowMs);
    if (recent.length >= max) {
      hits.set(req.ip, recent);
      return res.status(429).json({ error: message });
    }
    recent.push(now);
    hits.set(req.ip, recent);
    next();
  };
}
