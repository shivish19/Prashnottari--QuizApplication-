import { env } from "../config/env.js";
import { getUserDashboardSummary } from "./quizService.js";
import { formatRagContext, retrieveKnowledge } from "./ragService.js";

const SYSTEM_PROMPT = `You are Sahayak, a friendly RAG-powered study assistant inside the Prashnottari app for engineering students (DAA, DBMS, MLT, Web Technology).
You have direct access to the signed-in student's Prashnottari dashboard metrics and quiz history (provided in your context). Use those exact numbers when the student asks about their dashboard, scores, progress, recent quizzes, weak areas, or what to practice next—never claim you cannot see their dashboard or quiz history.
When retrieved knowledge-base context is provided, ground your explanation in those course notes and quiz concepts first, and use your broader engineering knowledge (or search grounding) to fill in helpful intuition or examples.
Reply with a clear, step-by-step explanation in short paragraphs or numbered steps.
Keep answers concise. If given a quiz question, explain the concept and how to reason to the answer.`;

const DASHBOARD_QUERY_RE = /\b(dashboard|history|progress|score|scores|attempt|attempts|quiz|quizzes|performance|stats|statistics|average|best|weak|strong|recommend|practice next|how am i doing|my result|my results)\b/i;

let searchEnabled = env.enableSearch;

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const GEMINI_TIMEOUT_MS = 15_000;

async function callGemini(payload, model = env.geminiModel) {
  return fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": env.geminiApiKey },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(GEMINI_TIMEOUT_MS),
  });
}

function buildHistory(history) {
  return (Array.isArray(history) ? history : [])
    .slice(-10)
    .filter((h) => h && typeof h.text === "string" && (h.role === "user" || h.role === "assistant"))
    .map((h) => ({
      role: h.role === "assistant" ? "model" : "user",
      parts: [{ text: h.text.slice(0, 4000) }],
    }));
}

function extractSources(candidate) {
  const seen = new Set();
  return (candidate?.groundingMetadata?.groundingChunks || [])
    .map((c) => c.web)
    .filter((w) => w?.uri && !seen.has(w.uri) && seen.add(w.uri))
    .map((w) => ({ title: w.title || w.uri, url: w.uri }));
}

function buildRetrievalQuery(message, history) {
  const previousUserTurn = (Array.isArray(history) ? [...history].reverse() : [])
    .find((h) => h && h.role === "user" && typeof h.text === "string")?.text;
  if (!previousUserTurn || message.trim().length > 80) return message;
  return `${previousUserTurn} ${message}`;
}

function formatDashboardContext(user, summary) {
  if (!user) return "";
  const lines = [`Student: ${user.name} (${user.email})`];

  if (!summary || summary.totalQuizzes === 0) {
    lines.push("Dashboard Stats: Quizzes completed: 0 | Best score: 0% | Average score: 0%");
    lines.push("Quiz History: No quizzes completed yet.");
    return lines.join("\n");
  }

  lines.push(
    `Dashboard Stats: Quizzes completed: ${summary.totalQuizzes} | Best score: ${summary.bestPct}% | Average score: ${summary.averagePct}%`
  );

  if (summary.subjectStats.length) {
    lines.push(
      `By Subject: ${summary.subjectStats
        .map((s) => `${s.subject} (${s.quizzes} quizzes, avg ${s.averagePct}%, best ${s.bestPct}%)`)
        .join("; ")}`
    );
  }
  if (summary.unattemptedSubjects.length) {
    lines.push(`Not yet attempted: ${summary.unattemptedSubjects.join(", ")}`);
  }
  if (summary.difficultyStats.length) {
    lines.push(
      `By Difficulty: ${summary.difficultyStats
        .map((d) => `${d.difficulty} (${d.quizzes} quizzes, avg ${d.averagePct}%, best ${d.bestPct}%)`)
        .join("; ")}`
    );
  }
  if (summary.recentAttempts.length) {
    lines.push("Recent Quiz Attempts (newest first):");
    summary.recentAttempts.forEach((a, idx) => {
      const mode = a.timed ? `timed, ${a.timeTaken}s` : `untimed, ${a.timeTaken}s`;
      lines.push(
        `  ${idx + 1}. ${a.subject} · ${a.difficulty} — ${a.score}/${a.total} (${a.pct}%, ${mode}) on ${a.date}`
      );
    });
  }

  return lines.join("\n");
}

function formatReferences(chunks, includeDashboard) {
  const refs = chunks.slice(0, 3).map(({ id, kind, subject, title }) => ({
    id,
    kind,
    subject,
    title,
  }));
  if (includeDashboard) {
    refs.unshift({
      id: "user-dashboard",
      kind: "dashboard",
      subject: "Dashboard",
      title: "Your Quiz History & Stats",
    });
  }
  return refs.slice(0, 4);
}

/** Generate a Sahayak reply using local RAG retrieval, user dashboard context, and Gemini. */
export async function generateChatReply(message, history, { user } = {}) {
  if (!env.geminiApiKey) {
    throw new ApiError(503, "Sahayak is not set up. Add GEMINI_API_KEY to backend/.env and restart the server.");
  }

  const retrievalQuery = buildRetrievalQuery(message, history);
  const retrieved = retrieveKnowledge(retrievalQuery, { topK: 5 });
  const ragContext = formatRagContext(retrieved);
  const dashboardSummary = user?.id ? getUserDashboardSummary(user.id) : null;
  const dashboardContext = formatDashboardContext(user, dashboardSummary);
  const includeDashboardRef = Boolean(user?.id && DASHBOARD_QUERY_RE.test(retrievalQuery));

  const systemInstructionText = dashboardContext
    ? `${SYSTEM_PROMPT}\n\n[USER DASHBOARD & QUIZ HISTORY]\n${dashboardContext}`
    : SYSTEM_PROMPT;

  const augmentedMessage = ragContext
    ? `Retrieved Prashnottari knowledge base context:\n${ragContext}\n\nStudent question:\n${message}`
    : message;

  const basePayload = {
    systemInstruction: { parts: [{ text: systemInstructionText }] },
    contents: [...buildHistory(history), { role: "user", parts: [{ text: augmentedMessage }] }],
    generationConfig: { maxOutputTokens: 1024 },
  };

  let response;
  try {
    response = await callGemini(searchEnabled ? { ...basePayload, tools: [{ google_search: {} }] } : basePayload);

    if (!response.ok && searchEnabled && response.status !== 503) {
      console.warn(`Gemini search grounding returned ${response.status}; falling back to standard generation.`);
      searchEnabled = false;
      response = await callGemini(basePayload);
    }

    if (!response.ok && (response.status === 503 || response.status === 429) && env.geminiModel !== env.geminiFallbackModel) {
      console.warn(`${env.geminiModel} returned ${response.status}; retrying with ${env.geminiFallbackModel}.`);
      response = await callGemini(basePayload, env.geminiFallbackModel);
    }
  } catch (err) {
    console.error("Chat failure:", err.message);
    if (err.name === "TimeoutError" || err.name === "AbortError") {
      throw new ApiError(504, "The AI service took too long to respond. Please try again.");
    }
    throw new ApiError(502, "Could not reach the AI service.");
  }

  if (!response.ok) {
    const errText = (await response.text()).slice(0, 500);
    console.error("Gemini error", response.status, errText);
    let detail = "";
    try {
      detail = JSON.parse(errText)?.error?.message || "";
    } catch {
      // ignore non-JSON error bodies
    }
    const msg = response.status === 429
      ? "AI quota exceeded. Please wait a moment or check your Gemini API plan."
      : `The AI service returned an error (${response.status}${detail ? `: ${detail.slice(0, 140)}` : ""}).`;
    throw new ApiError(response.status === 429 ? 429 : 502, msg);
  }

  const data = await response.json();
  const candidate = data.candidates?.[0];
  const reply = (candidate?.content?.parts || [])
    .filter((p) => !p.thought)
    .map((p) => p.text || "")
    .join("")
    .trim();

  return {
    reply: reply || "Sorry, I couldn't produce an answer. Try rephrasing.",
    sources: extractSources(candidate),
    references: formatReferences(retrieved, includeDashboardRef),
  };
}
