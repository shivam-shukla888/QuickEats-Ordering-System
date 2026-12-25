import { createContext, useContext, useState, useEffect } from 'react';
import api, { saveSession, refreshSession } from '../api/axiosInstance';

const AuthContext = createContext();
function readSession() {
  try {
    const user = JSON.parse(localStorage.getItem('quickeats_user'));
    const token = localStorage.getItem('quickeats_token');
    if (!user?.id || !token || !localStorage.getItem('quickeats_refresh_token')) return { user: null, token: null };
    // Only use the expiry hint to schedule refresh. The API enforces access.
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const { exp, sub, role } = JSON.parse(atob(payload));
    if (sub === user.email && role === user.role && exp * 1000 > Date.now() + 15000) return { user, token };
  } catch { /* Ignore damaged session data. */ }
  return { user: null, token: null };
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(readSession);
  const [initializing, setInitializing] = useState(() => !session.token && !!localStorage.getItem('quickeats_refresh_token'));
  useEffect(() => {
    const sync = () => setSession(readSession());
    window.addEventListener('sessionchange', sync);
    window.addEventListener('storage', sync);
    if (!readSession().token) refreshSession().catch(() => {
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
