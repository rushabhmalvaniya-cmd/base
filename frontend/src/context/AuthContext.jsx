import { createContext, useCallback, useContext, useState } from 'react';
import { loginRequest } from '@/services/authService';

const AuthContext = createContext(null);
const KEY = 'auth';

const read = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY));
  } catch {
    return null;
  }
};

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(read);

  const login = useCallback(async (email, password) => {
    const { data } = await loginRequest(email, password);
    localStorage.setItem(KEY, JSON.stringify(data));
    setAuth(data);
    return data.user;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(KEY);
    setAuth(null);
  }, []);

  const updateUser = useCallback((patch) => {
    setAuth((prev) => {
      if (!prev) return prev;
      const next = { ...prev, user: { ...prev.user, ...patch } };
      localStorage.setItem(KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  return (
    <AuthContext.Provider
      value={{ user: auth?.user ?? null, token: auth?.token ?? null, login, logout, updateUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);