import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import * as authApi from "../api/auth.js";
import { setUnauthorizedHandler } from "../api/client.js";
import {
  clearStoredToken,
  getStoredToken,
  setStoredToken,
} from "./tokenStorage.js";
import { AuthContext } from "./useAuth.js";

function normalizeUser(rawUser) {
  if (!rawUser) return null;
  return {
    ...rawUser,
    id: rawUser.id || rawUser._id,
  };
}

export function AuthProvider({ children }) {
  const navigate = useNavigate();
  const [token, setToken] = useState(() => getStoredToken());
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(getStoredToken()));
  const [authError, setAuthError] = useState(null);

  const handleSessionExpired = useCallback(() => {
    clearStoredToken();
    setToken(null);
    setUser(null);
    setLoading(false);
    setAuthError("Your session has expired. Please log in again.");
    navigate("/login?expired=1", { replace: true });
  }, [navigate]);

  useEffect(() => {
    setUnauthorizedHandler(handleSessionExpired);
    return () => setUnauthorizedHandler(null);
  }, [handleSessionExpired]);

  useEffect(() => {
    let active = true;
    const initialToken = getStoredToken();

    if (!initialToken) {
      return undefined;
    }

    authApi
      .getProfile()
      .then((data) => {
        if (!active) return;
        setUser(normalizeUser(data.user));
        setAuthError(null);
      })
      .catch((err) => {
        if (!active) return;
        clearStoredToken();
        setToken(null);
        setUser(null);
        if (err?.status !== 401) {
          setAuthError(err?.message || "Failed to restore session");
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (credentials) => {
    setAuthError(null);
    setLoading(true);
    try {
      const data = await authApi.login(credentials);
      setStoredToken(data.token);
      const profileData = await authApi.getProfile();
      if (!profileData?.user) {
        throw new Error("Unable to load user profile.");
      }
      const normalized = normalizeUser(profileData.user);
      setToken(data.token);
      setUser(normalized);
      return normalized;
    } catch (err) {
      clearStoredToken();
      setToken(null);
      setUser(null);
      setAuthError(err?.message || "Login failed");
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const signup = useCallback(async (payload) => {
    setAuthError(null);
    setLoading(true);
    try {
      const data = await authApi.signup(payload);
      setStoredToken(data.token);
      setToken(data.token);
      const normalized = normalizeUser(data.user);
      setUser(normalized);
      return normalized;
    } catch (err) {
      setAuthError(err?.message || "Signup failed");
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(() => {
    clearStoredToken();
    setToken(null);
    setUser(null);
    setAuthError(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    const data = await authApi.getProfile();
    const normalized = normalizeUser(data.user);
    setUser(normalized);
    return normalized;
  }, []);

  const updateUser = useCallback((rawUser) => {
    const normalized = normalizeUser(rawUser);
    setUser(normalized);
    return normalized;
  }, []);

  const value = useMemo(
    () => ({
      user,
      token,
      loading,
      authError,
      isAuthenticated: Boolean(token && user),
      login,
      signup,
      logout,
      refreshProfile,
      updateUser,
    }),
    [user, token, loading, authError, login, signup, logout, refreshProfile, updateUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
