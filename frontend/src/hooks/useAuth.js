import { useCallback, useEffect, useState } from "react";
import {
  getCurrentUser,
  loginUser,
  logoutUser,
  registerUser,
  requestPasswordReset,
  resetPassword,
  verifyLogin,
  verifyRegistration,
} from "../services/api.js";

/** Manage authenticated user session and verification flows against the backend. */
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

  const runAuthAction = async (action) => {
    setAuthBusy(true);
    setAuthError("");
    try {
      return await action();
    } catch (err) {
      setAuthError(err.message);
      throw err;
    } finally {
      setAuthBusy(false);
    }
  };

  const login = (credentials) => runAuthAction(() => loginUser(credentials));

  const confirmLogin = (payload) =>
    runAuthAction(async () => {
      const data = await verifyLogin(payload);
      setUser(data.user);
      return data.user;
    });

  const register = (details) => runAuthAction(() => registerUser(details));

  const confirmRegister = (payload) =>
    runAuthAction(async () => {
      const data = await verifyRegistration(payload);
      setUser(data.user);
      return data.user;
    });

  const forgotPassword = (payload) => runAuthAction(() => requestPasswordReset(payload));

  const confirmResetPassword = (payload) => runAuthAction(() => resetPassword(payload));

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
    confirmLogin,
    register,
    confirmRegister,
    forgotPassword,
    confirmResetPassword,
    logout,
    clearSession,
  };
}
