import { db } from "../db/database.js";
import { QUESTIONS, SUBJECTS, DIFFICULTIES } from "../data/questions.js";

const questionsById = new Map(QUESTIONS.map((q) => [q.id, q]));

const questionCounts = SUBJECTS.reduce((acc, subject) => {
  acc[subject] = DIFFICULTIES.reduce((levels, difficulty) => {
    levels[difficulty] = QUESTIONS.filter((q) => q.subject === subject && q.difficulty === difficulty).length;
    return levels;
  }, {});
  return acc;
}, {});

function shuffle(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const insertAttemptStmt = db.prepare(`
  INSERT INTO quiz_attempts (user_id, subject, difficulty, score, total, timed, time_taken, created_at)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  RETURNING id, subject, difficulty, score, total, timed, time_taken, created_at
`);

const listAttemptsStmt = db.prepare(`
  SELECT id, subject, difficulty, score, total, timed, time_taken, created_at
  FROM quiz_attempts
  WHERE user_id = ?
  ORDER BY created_at DESC, id DESC
  LIMIT ?
`);

const deleteAttemptsStmt = db.prepare("DELETE FROM quiz_attempts WHERE user_id = ?");

function formatAttempt(row) {
  return {
    id: row.id,
    subject: row.subject,
    difficulty: row.difficulty,
    score: row.score,
    total: row.total,
    timed: Boolean(row.timed),
    timeTaken: row.time_taken,
    date: row.created_at,
  };
}

/** Return available quiz subjects, difficulty levels, and question counts. */
export function getMetadata() {
  return { subjects: SUBJECTS, difficulties: DIFFICULTIES, counts: questionCounts };
}

/** Return shuffled quiz questions for a subject and difficulty without revealing answers. */
export function getQuestions(subject, difficulty, count) {
  const pool = QUESTIONS.filter((q) => q.subject === subject && q.difficulty === difficulty);
  if (!pool.length) return [];

  const limit = count ? Math.min(count, pool.length) : pool.length;
  const selected = shuffle(pool).slice(0, limit);
  return selected.map(({ answer, explanation, ...safeQuestion }) => safeQuestion);
}

/** Grade submitted answers against the answer key and return per-question results. */
export function gradeAnswers(answers) {
  let score = 0;
  let subject = null;
  let difficulty = null;
  const results = [];

  for (const item of answers) {
    const question = questionsById.get(item?.id);
    if (!question) continue;

    if (!subject) subject = question.subject;
    if (!difficulty) difficulty = question.difficulty;

    const selected = Number.isInteger(item.answer) ? item.answer : null;
    const isCorrect = selected === question.answer;
    if (isCorrect) score++;

    results.push({
      id: question.id,
      selected,
      correct: question.answer,
      isCorrect,
      explanation: question.explanation,
    });
  }

  return { score, total: results.length, results, subject, difficulty };
}

/** Grade a quiz submission and save the attempt record for the authenticated user. */
export function gradeAndRecordAttempt({ userId, answers, timed = false, timeTaken = 0 }) {
  const { score, total, results, subject, difficulty } = gradeAnswers(answers);
  if (!total || !subject || !difficulty) {
    const err = new Error("No valid quiz questions were found in answers.");
    err.status = 400;
    throw err;
  }

  const safeTimeTaken = Math.max(0, Math.round(Number(timeTaken) || 0));
  const row = insertAttemptStmt.get(
    userId,
    subject,
    difficulty,
    score,
    total,
    timed ? 1 : 0,
    safeTimeTaken,
    new Date().toISOString()
  );

  return { score, total, results, attempt: formatAttempt(row) };
}

/** Return saved quiz attempts for a user, newest first. */
export function getUserAttempts(userId, limit = 50) {
  return listAttemptsStmt.all(userId, limit).map(formatAttempt);
}

/** Build an aggregate dashboard summary and recent attempt list for a user. */
export function getUserDashboardSummary(userId) {
  const attempts = getUserAttempts(userId, 200);
  if (!attempts.length) {
    return {
      totalQuizzes: 0,
      bestPct: 0,
      averagePct: 0,
      subjectStats: [],
      difficultyStats: [],
      unattemptedSubjects: [...SUBJECTS],
      recentAttempts: [],
    };
  }

  const withPct = attempts.map((a) => ({
    ...a,
    pct: a.total > 0 ? Math.round((a.score / a.total) * 100) : 0,
  }));

  const bestPct = Math.max(...withPct.map((a) => a.pct));
  const averagePct = Math.round(withPct.reduce((sum, a) => sum + a.pct, 0) / withPct.length);

  const bySubject = new Map();
  const byDifficulty = new Map();

  for (const a of withPct) {
    const s = bySubject.get(a.subject) || { subject: a.subject, quizzes: 0, sumPct: 0, bestPct: 0, lastDate: a.date };
    s.quizzes += 1;
    s.sumPct += a.pct;
    s.bestPct = Math.max(s.bestPct, a.pct);
    bySubject.set(a.subject, s);

    const d = byDifficulty.get(a.difficulty) || { difficulty: a.difficulty, quizzes: 0, sumPct: 0, bestPct: 0 };
    d.quizzes += 1;
    d.sumPct += a.pct;
    d.bestPct = Math.max(d.bestPct, a.pct);
    byDifficulty.set(a.difficulty, d);
  }

  const subjectStats = [...bySubject.values()].map((s) => ({
    subject: s.subject,
    quizzes: s.quizzes,
    averagePct: Math.round(s.sumPct / s.quizzes),
    bestPct: s.bestPct,
    lastDate: s.lastDate,
  }));

  const difficultyStats = [...byDifficulty.values()].map((d) => ({
    difficulty: d.difficulty,
    quizzes: d.quizzes,
    averagePct: Math.round(d.sumPct / d.quizzes),
    bestPct: d.bestPct,
  }));

  const unattemptedSubjects = SUBJECTS.filter((s) => !bySubject.has(s));

  return {
    totalQuizzes: withPct.length,
    bestPct,
    averagePct,
    subjectStats,
    difficultyStats,
    unattemptedSubjects,
    recentAttempts: withPct.slice(0, 15),
  };
}

/** Delete all saved quiz attempts for a user. */
export function clearUserAttempts(userId) {
  deleteAttemptsStmt.run(userId);
}
