import { createContext, useContext, useState, useEffect } from 'react';
import api, { saveSession, refreshSession } from '../api/axiosInstance';

const AuthContext = createContext();
function readSession() {
  try {
    const user = JSON.parse(localStorage.getItem('quickeats_user'));
    const token = localStorage.getItem('quickeats_token');
    if (user?.email && token && localStorage.getItem('quickeats_refresh_token')) return { user, token };
  } catch { /* Ignore damaged session data. */ }
  return { user: null, token: null };
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(readSession);
  const [initializing, setInitializing] = useState(Boolean(session.token));
  useEffect(() => {
    const sync = () => setSession(readSession());
    window.addEventListener('sessionchange', sync);
    window.addEventListener('storage', sync);
    refreshSession().catch(() => {
      // Keep the session during a temporary connection failure.
    }).finally(() => setInitializing(false));
    return () => {
      window.removeEventListener('sessionchange', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  function logout() {
    const refreshToken = localStorage.getItem('quickeats_refresh_token');
    saveSession(null);
    if (refreshToken) api.post('/api/auth/logout', { refreshToken }).catch(() => {});
  }

  return <AuthContext.Provider value={{ ...session, initializing, isAuthenticated: !!session.token, login: saveSession, logout }}>
    {children}
  </AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);
