import app from "./app.js";
import { env } from "./config/env.js";

app.listen(env.port, () => {
  const status = env.geminiApiKey ? "" : "  (no GEMINI_API_KEY set: chatbot disabled)";
  console.log(`Backend running on http://localhost:${env.port}${status}`);
});
