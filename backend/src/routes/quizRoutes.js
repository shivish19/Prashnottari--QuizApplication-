import { Router } from "express";
import {
  clearAttempts,
  listAttempts,
  listQuestions,
  listSubjects,
  submitQuiz,
} from "../controllers/quizController.js";
import { requireAuth } from "../middleware/authMiddleware.js";

const router = Router();

router.use(requireAuth);

router.get("/subjects", listSubjects);
router.get("/questions", listQuestions);
router.post("/submit", submitQuiz);
router.get("/attempts", listAttempts);
router.delete("/attempts", clearAttempts);

export default router;
