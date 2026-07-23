import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [isAdmin, setIsAdmin] = useState(() => {
    try {
      return localStorage.getItem('anon_admin_auth') === 'true';
    } catch (e) {
      console.warn('localStorage is not available in this environment:', e);
      return false;
    }
  });

  const login = (email, password) => {
    // Developer/Admin single role credentials
    if ((email === 'admin@crypto.chat' && password === 'admin123') || (email === 'dinesh.mehta123451@gmail.com' && password === '@@7015093116dD')) {
      setIsAdmin(true);
      try {
        localStorage.setItem('anon_admin_auth', 'true');
      } catch (e) {
        console.warn('Could not persist admin auth to localStorage:', e);
      }
      return true;
    }
    return false;
  };

  const logout = () => {
    setIsAdmin(false);
    try {
      localStorage.removeItem('anon_admin_auth');
    } catch (e) {
      // ignore
    }
  };

  return (
    <AuthContext.Provider value={{ isAdmin, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);