import { Router } from "express";
import authRoutes from "./authRoutes.js";
import quizRoutes from "./quizRoutes.js";
import chatRoutes from "./chatRoutes.js";

const router = Router();

router.get("/health", (_req, res) => res.json({ ok: true }));
router.use("/api", authRoutes);
router.use("/api", quizRoutes);
router.use("/api", chatRoutes);

export default router;
