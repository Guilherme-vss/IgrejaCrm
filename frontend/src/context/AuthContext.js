import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { loginUser, registerUser } from '../api/client';

const STORAGE_KEY = 'igreja_auth';

const AuthContext = createContext(null);

function loadStored() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { token: null, nome: null, email: null, role: null };
    return JSON.parse(raw);
  } catch {
    return { token: null, nome: null, email: null, role: null };
  }
}

export function AuthProvider({ children }) {
  const [state, setState] = useState(() => loadStored());

  const persist = useCallback((next) => {
    setState(next);
    if (next.token) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  }, []);

  const login = useCallback(
    async (email, senha) => {
      const data = await loginUser({ email, senha });
      persist({
        token: data.token,
        nome: data.nome,
        email: data.email,
        role: data.role,
      });
    },
    [persist]
  );

  const register = useCallback(
    async (nome, email, senha, birthDate) => {
      const data = await registerUser({ nome, email, senha, birthDate });
      persist({
        token: data.token,
        nome: data.nome,
        email: data.email,
        role: data.role,
      });
    },
    [persist]
  );

  const logout = useCallback(() => {
    persist({ token: null, nome: null, email: null, role: null });
  }, [persist]);

  const value = useMemo(
    () => ({
      token: state.token,
      nome: state.nome,
      email: state.email,
      role: state.role,
      isAuthenticated: Boolean(state.token),
      isLeader: state.role === 'LEADER' || state.role === 'ADMIN',
      isAdmin: state.role === 'ADMIN',
      login,
      register,
      logout,
    }),
    [state.token, state.nome, state.email, state.role, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
