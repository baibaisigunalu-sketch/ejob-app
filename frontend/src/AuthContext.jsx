import { useCallback, useEffect, useMemo, useState } from 'react';
import { ApiError, fetchCurrentUser, logoutApi } from './api.js';
import { AuthContext } from './useAuth.js';

const AUTH_STORAGE_KEY = 'ejob_auth_user';

function loadStoredUser() {
  try {
    const raw = window.sessionStorage.getItem(AUTH_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveStoredUser(user) {
  try {
    if (user) {
      window.sessionStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
    } else {
      window.sessionStorage.removeItem(AUTH_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => loadStoredUser());
  const [authChecking, setAuthChecking] = useState(true);

  const setAuthenticatedUser = useCallback((nextUser) => {
    setUser(nextUser);
    saveStoredUser(nextUser);
  }, []);

  const clearAuth = useCallback(() => {
    setUser(null);
    saveStoredUser(null);
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutApi();
    } finally {
      clearAuth();
    }
  }, [clearAuth]);

  useEffect(() => {
    let active = true;

    const verifySession = async () => {
      try {
        const current = await fetchCurrentUser();
        if (active) {
          setAuthenticatedUser(current);
        }
      } catch (err) {
        if (!active) return;
        if (err instanceof ApiError && err.status === 401) {
          clearAuth();
        }
      } finally {
        if (active) {
          setAuthChecking(false);
        }
      }
    };

    void verifySession();
    return () => {
      active = false;
    };
  }, [clearAuth, setAuthenticatedUser]);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      authChecking,
      setAuthenticatedUser,
      clearAuth,
      logout,
    }),
    [user, authChecking, setAuthenticatedUser, clearAuth, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
