import path from "node:path";
import dotenv from "dotenv";

dotenv.config({ path: new URL("../../.env", import.meta.url) });

const defaultDbPath = path.resolve(import.meta.dirname, "../../data/prashnottari.db");

export const env = {
  port: Number(process.env.PORT) || 5000,
  corsOrigin: process.env.FRONTEND_URL || "*",
  dbPath: process.env.DB_PATH ? path.resolve(process.env.DB_PATH) : defaultDbPath,
  sessionTtlDays: Number(process.env.SESSION_TTL_DAYS) || 7,
  isProd: process.env.NODE_ENV === "production",
  geminiApiKey: process.env.GEMINI_API_KEY || "",
  geminiModel: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
  geminiFallbackModel: process.env.GEMINI_FALLBACK_MODEL || "gemini-3.5-flash-lite",
  enableSearch: process.env.ENABLE_SEARCH !== "false",
};
