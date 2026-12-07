import {
  clearUserAttempts,
  getMetadata,
  getQuestions,
  getUserAttempts,
  gradeAndRecordAttempt,
} from "../services/quizService.js";

export function listSubjects(_req, res) {
  res.json(getMetadata());
}

export function listQuestions(req, res) {
  const { subject, difficulty, count } = req.query;
  let parsedCount;

  if (count !== undefined && count !== "") {
    parsedCount = Number(count);
    if (!Number.isInteger(parsedCount) || parsedCount < 1) {
      return res.status(400).json({ error: "count must be a positive integer." });
    }
  }

  const questions = getQuestions(subject, difficulty, parsedCount);
  if (!questions.length) {
    return res.status(404).json({ error: "No questions found for that subject and difficulty." });
  }
  res.json(questions);
}

export function submitQuiz(req, res, next) {
  const { answers, timed, timeTaken } = req.body || {};
  if (!Array.isArray(answers) || !answers.length) {
    return res.status(400).json({ error: "answers must be a non-empty array." });
  }

  try {
    const outcome = gradeAndRecordAttempt({
      userId: req.user.id,
      answers,
      timed,
      timeTaken,
    });
    res.json(outcome);
  } catch (err) {
    next(err);
  }
}

export function listAttempts(req, res) {
  res.json({ attempts: getUserAttempts(req.user.id) });
}

export function clearAttempts(req, res) {
  clearUserAttempts(req.user.id);
  res.json({ ok: true });
}
