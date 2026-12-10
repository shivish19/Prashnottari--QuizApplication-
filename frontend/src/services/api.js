const API_BASE = import.meta.env.VITE_API_URL || "";

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

async function handleResponse(res) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(data.error || `Request failed (${res.status})`, res.status);
  }
  return data;
}

function request(path, options = {}) {
  const { headers, ...rest } = options;
  return fetch(`${API_BASE}${path}`, {
    credentials: "include",
    headers: { "Content-Type": "application/json", ...headers },
    ...rest,
  }).then(handleResponse);
}

const post = (path, body) =>
  request(path, { method: "POST", body: JSON.stringify(body) });

export const getCurrentUser = () => request("/api/auth/me");
export const registerUser = (payload) => post("/api/auth/register", payload);
export const verifyRegistration = (payload) => post("/api/auth/register/verify", payload);
export const loginUser = (payload) => post("/api/auth/login", payload);
export const verifyLogin = (payload) => post("/api/auth/login/verify", payload);
export const requestPasswordReset = (payload) => post("/api/auth/forgot-password", payload);
export const resetPassword = (payload) => post("/api/auth/reset-password", payload);
export const logoutUser = () => request("/api/auth/logout", { method: "POST" });

export const getQuizMetadata = () => request("/api/subjects");

export const getQuestions = (subject, difficulty, count) => {
  const params = new URLSearchParams({ subject, difficulty });
  if (count) params.set("count", String(count));
  return request(`/api/questions?${params.toString()}`);
};

export const submitAnswers = (answers, { timed = false, timeTaken = 0 } = {}) =>
  post("/api/submit", { answers, timed, timeTaken });

export const getAttempts = () => request("/api/attempts");
export const clearAttempts = () => request("/api/attempts", { method: "DELETE" });

export const sendChat = (message, history) => post("/api/chat", { message, history });
