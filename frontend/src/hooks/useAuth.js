import { useCallback, useEffect, useState } from "react";
import {
  getCurrentUser,
  loginUser,
  logoutUser,
  registerUser,
} from "../services/api.js";

/** Manage authenticated user session state against the backend. */
export function useAuth() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState("");

  useEffect(() => {
    let active = true;
    getCurrentUser()
      .then((data) => {
        if (active) setUser(data.user || null);
      })
      .catch((err) => {
        if (!active) return;
        setUser(null);
        if (err.status !== 401) {
          setAuthError(`${err.message} — is the backend running on port 5000?`);
        }
      })
      .finally(() => {
        if (active) setChecking(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const login = async (credentials) => {
    setAuthBusy(true);
    setAuthError("");
    try {
      const data = await loginUser(credentials);
      setUser(data.user);
      return data.user;
    } catch (err) {
      setAuthError(err.message);
      throw err;
    } finally {
      setAuthBusy(false);
    }
  };

  const register = async (details) => {
    setAuthBusy(true);
    setAuthError("");
    try {
      const data = await registerUser(details);
      setUser(data.user);
      return data.user;
    } catch (err) {
      setAuthError(err.message);
      throw err;
    } finally {
      setAuthBusy(false);
    }
  };

  const logout = useCallback(async () => {
    setAuthBusy(true);
    setAuthError("");
    try {
      await logoutUser();
    } finally {
      setUser(null);
      setAuthBusy(false);
    }
  }, []);

  const clearSession = useCallback(() => {
    setUser(null);
  }, []);

  return {
    user,
    checking,
    authBusy,
    authError,
    clearAuthError: () => setAuthError(""),
    login,
    register,
    logout,
    clearSession,
  };
}
