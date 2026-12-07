import { generateChatReply } from "../services/chatService.js";

export async function postChat(req, res, next) {
  const { message, history } = req.body || {};
  if (typeof message !== "string" || !message.trim() || message.length > 4000) {
    return res.status(400).json({ error: "message must be a non-empty string (max 4000 chars)." });
  }

  try {
    const result = await generateChatReply(message, history, { user: req.user });
    res.json(result);
  } catch (err) {
    next(err);
  }
}
