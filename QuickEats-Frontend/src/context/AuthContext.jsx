import React, { createContext, useContext, useState, useEffect } from 'react';
import { readSession, refreshKeyValue, refreshSession, saveSession, logout } from '../api/session';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [session, setSession] = useState(readSession);
  const [initializing, setInitializing] = useState(() => !session.token && !!refreshKeyValue());

  useEffect(() => {
    let active = true;
    const sync = () => {
      if (!active) return;
      setSession(readSession());
      setInitializing(false);
    };
    const storage = (event) => {
      if (!event.key || ['quickeats_user','quickeats_token','quickeats_refresh_token'].includes(event.key)) sync();
    };
    window.addEventListener('quickeats-session', sync);
    window.addEventListener('storage', storage);
    if (!readSession().token && refreshKeyValue()) {
      refreshSession().then(sync, sync);
    } else sync();
    return () => {
      active = false;
      window.removeEventListener('quickeats-session', sync);
      window.removeEventListener('storage', storage);
    };
  }, []);

  return (
    <AuthContext.Provider value={{ ...session, isAuthenticated: !!session.token, login: saveSession, logout, initializing }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
