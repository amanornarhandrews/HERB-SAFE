import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, getToken, setToken } from '../services/api';

const AuthContext = createContext(null);

/**
 * Account state for the whole app.
 *
 * `user` is null for guests, which is a fully supported way to use HerbSafe -
 * every feature works, nothing is saved. Components should treat signing in as
 * something that *adds* history, never as a gate in front of the checker.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // Starts true only when a token exists, so guests never see a loading flash.
  const [loading, setLoading] = useState(Boolean(getToken()));

  // Restore the session on load by validating the stored token.
  useEffect(() => {
    if (!getToken()) return;
    let cancelled = false;
    (async () => {
      try {
        const { user: me } = await api.me();
        if (!cancelled) setUser(me);
      } catch {
        // Expired or invalid: drop it and continue as a guest.
        setToken(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const signIn = useCallback(async (email, password) => {
    const { token, user: me } = await api.login(email, password);
    setToken(token);
    setUser(me);
    return me;
  }, []);

  const signUp = useCallback(async (email, password, displayName) => {
    const { token, user: me } = await api.register(email, password, displayName);
    setToken(token);
    setUser(me);
    return me;
  }, []);

  const signOut = useCallback(() => {
    setToken(null);
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, loading, signIn, signUp, signOut, isGuest: !user }),
    [user, loading, signIn, signUp, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
