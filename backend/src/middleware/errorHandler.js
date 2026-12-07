/** Handle unmatched API routes. */
export function notFoundHandler(_req, res) {
  res.status(404).json({ error: "Route not found." });
}

/** Centralized Express error handler. */
export function errorHandler(err, _req, res, _next) {
  const status = err.status || 500;
  const message = status >= 500 && !err.status ? "Internal server error." : err.message;
  if (status >= 500) console.error(err);
  res.status(status).json({ error: message });
}
