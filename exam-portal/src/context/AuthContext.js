import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext(null);

// Mock users DB (in production, this would be a real backend)
const USERS_KEY = 'exam_portal_users';
const SESSION_KEY = 'exam_portal_session';

const defaultUsers = [
  { id: 'admin1', name: 'Admin User', email: 'admin@exam.com', password: 'admin123', role: 'admin', avatar: 'A' },
  { id: 'u1', name: 'Alex Johnson', email: 'alex@exam.com', password: 'pass123', role: 'user', avatar: 'AJ' },
  { id: 'u2', name: 'Priya Sharma', email: 'priya@exam.com', password: 'pass123', role: 'user', avatar: 'PS' },
];

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Init users in localStorage
    if (!localStorage.getItem(USERS_KEY)) {
      localStorage.setItem(USERS_KEY, JSON.stringify(defaultUsers));
    }
    // Restore session
    const session = localStorage.getItem(SESSION_KEY);
    if (session) {
      try { setUser(JSON.parse(session)); } catch {}
    }
    setLoading(false);
  }, []);

  const login = (email, password) => {
    const users = JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
    const found = users.find(u => u.email === email && u.password === password);
    if (!found) throw new Error('Invalid credentials');
    const { password: _, ...safeUser } = found;
    setUser(safeUser);
    localStorage.setItem(SESSION_KEY, JSON.stringify(safeUser));
    return safeUser;
  };

  const register = (name, email, password) => {
    const users = JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
    if (users.find(u => u.email === email)) throw new Error('Email already exists');
    const newUser = {
      id: 'u' + Date.now(),
      name, email, password,
      role: 'user',
      avatar: name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    };
    users.push(newUser);
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
    const { password: _, ...safeUser } = newUser;
    setUser(safeUser);
    localStorage.setItem(SESSION_KEY, JSON.stringify(safeUser));
    return safeUser;
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem(SESSION_KEY);
  };

  return (
    <AuthContext.Provider value={{ user, login, register, logout, loading }}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
