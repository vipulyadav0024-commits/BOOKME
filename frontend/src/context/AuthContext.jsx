import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getMe, login as loginRequest, register as registerRequest } from '../api/auth';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('token')));

  const logout = useCallback(() => {
    localStorage.removeItem('token');
    setUser(null);
  }, []);

  const refresh = useCallback(async () => {
    const { data } = await getMe();
    setUser(data.user);
    return data.user;
  }, []);

  useEffect(() => {
    if (!localStorage.getItem('token')) return;
    refresh()
      .catch(() => localStorage.removeItem('token'))
      .finally(() => setLoading(false));
  }, [refresh]);

  useEffect(() => {
    const onUnauthorized = (event) => {
      if (!event.detail?.admin) setUser(null);
    };
    window.addEventListener('bookme:unauthorized', onUnauthorized);
    return () => window.removeEventListener('bookme:unauthorized', onUnauthorized);
  }, []);

  const startSession = useCallback(({ token, user: nextUser }) => {
    localStorage.setItem('token', token);
    setUser(nextUser);
  }, []);

  const login = useCallback(async (credentials) => {
    const { data } = await loginRequest(credentials);
    startSession(data);
  }, [startSession]);

  const register = useCallback(async (payload) => {
    const { data } = await registerRequest(payload);
    startSession(data);
  }, [startSession]);

  const value = useMemo(
    () => ({ user, setUser, loading, login, register, logout, refresh }),
    [user, loading, login, register, logout, refresh]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
