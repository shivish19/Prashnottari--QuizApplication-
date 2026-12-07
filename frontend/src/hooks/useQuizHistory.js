import { useCallback, useEffect, useState } from "react";
import { clearAttempts, getAttempts } from "../services/api.js";

/** Manage quiz attempt history synced with the backend SQLite database. */
export function useQuizHistory(userId, onUnauthorized) {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!userId) {
      setHistory([]);
      return;
    }

    let active = true;
    setLoading(true);
    getAttempts()
      .then((data) => {
        if (active) setHistory(data.attempts || []);
      })
      .catch((err) => {
        if (!active) return;
        if (err.status === 401) {
          onUnauthorized?.();
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [userId, onUnauthorized]);

  const recordAttempt = useCallback((attempt) => {
    if (!attempt) return;
    setHistory((prev) => [attempt, ...prev].slice(0, 50));
  }, []);

  const resetHistory = useCallback(async () => {
    await clearAttempts();
    setHistory([]);
  }, []);

  return { history, loading, recordAttempt, resetHistory };
}
