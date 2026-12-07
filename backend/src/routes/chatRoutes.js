import { Router } from "express";
import { postChat } from "../controllers/chatController.js";
import { requireAuth } from "../middleware/authMiddleware.js";
import { createRateLimiter } from "../middleware/rateLimiter.js";

const router = Router();
const chatLimiter = createRateLimiter({
  windowMs: 60_000,
  max: 20,
  message: "Too many messages. Please wait a minute.",
});

router.post("/chat", requireAuth, chatLimiter, postChat);

export default router;
