import { Router } from "express";
import {
  forgotPassword,
  login,
  logout,
  me,
  register,
  resetPassword,
  verifyLogin,
  verifyRegister,
} from "../controllers/authController.js";
import { requireAuth } from "../middleware/authMiddleware.js";
import { createRateLimiter } from "../middleware/rateLimiter.js";

const router = Router();
const authLimiter = createRateLimiter({
  windowMs: 60_000,
  max: 20,
  message: "Too many authentication attempts. Please wait a minute.",
});

router.post("/auth/register", authLimiter, register);
router.post("/auth/register/verify", authLimiter, verifyRegister);
router.post("/auth/login", authLimiter, login);
router.post("/auth/login/verify", authLimiter, verifyLogin);
router.post("/auth/forgot-password", authLimiter, forgotPassword);
router.post("/auth/reset-password", authLimiter, resetPassword);
router.post("/auth/logout", logout);
router.get("/auth/me", requireAuth, me);

export default router;
