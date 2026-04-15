import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { loginUser, registerUser } from '../api/client';
import { coerceActiveArea, normalizeUserAreas } from '../ministryNav';

const STORAGE_KEY = 'igreja_auth';

const AuthContext = createContext(null);

function loadStored() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { token: null, nome: null, email: null, role: null, photoUrl: null, areas: [], activeArea: null };
    const parsed = JSON.parse(raw);
    return {
      token: parsed.token || null,
      nome: parsed.nome || null,
      email: parsed.email || null,
      role: parsed.role || null,
      photoUrl: parsed.photoUrl || null,
      areas: Array.isArray(parsed.areas) ? parsed.areas : [],
      activeArea: parsed.activeArea || null,
    };
  } catch {
    return { token: null, nome: null, email: null, role: null, photoUrl: null, areas: [], activeArea: null };
  }
}

function sanitizeAuthSlice(raw) {
  const areas = normalizeUserAreas(raw.areas);
  const activeArea = coerceActiveArea(areas, raw.role, raw.activeArea);
  return { ...raw, areas, activeArea };
}

export function AuthProvider({ children }) {
  const [state, setState] = useState(() => sanitizeAuthSlice(loadStored()));

  const persist = useCallback((next) => {
    const sanitized = sanitizeAuthSlice(next);
    setState(sanitized);
    if (sanitized.token) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sanitized));
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  }, []);

  const login = useCallback(
    async (email, senha) => {
      const data = await loginUser({
        email: String(email || '').trim().toLowerCase(),
        senha: String(senha || ''),
      });
      const areas = normalizeUserAreas(data.areas);
      const activeArea = coerceActiveArea(areas, data.role, null);
      persist({
        token: data.token,
        nome: data.nome,
        email: data.email,
        role: data.role,
        photoUrl: data.photoUrl || null,
        areas,
        activeArea,
      });
    },
    [persist]
  );

  const register = useCallback(
    async (nome, email, senha, birthDate, photoUrl) => {
      const data = await registerUser({
        nome: String(nome || '').trim(),
        email: String(email || '').trim().toLowerCase(),
        senha: String(senha || ''),
        birthDate,
        photoUrl,
      });
      const areas = normalizeUserAreas(data.areas);
      const activeArea = coerceActiveArea(areas, data.role, null);
      persist({
        token: data.token,
        nome: data.nome,
        email: data.email,
        role: data.role,
        photoUrl: data.photoUrl || null,
        areas,
        activeArea,
      });
    },
    [persist]
  );

  const logout = useCallback(() => {
    persist({ token: null, nome: null, email: null, role: null, photoUrl: null, areas: [], activeArea: null });
  }, [persist]);

  const setActiveArea = useCallback((areaCode) => {
    setState((prev) => {
      const areas = normalizeUserAreas(prev.areas);
      const activeArea = coerceActiveArea(areas, prev.role, areaCode);
      const next = {
        token: prev.token,
        nome: prev.nome,
        email: prev.email,
        role: prev.role,
        photoUrl: prev.photoUrl,
        areas,
        activeArea,
      };
      if (next.token) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
      return next;
    });
  }, []);

  /** Atualiza nome/foto/cargos na sessão local (ex.: admin editou o próprio cadastro). O JWT só muda após novo login. */
  const mergeSessionFields = useCallback((patch) => {
    setState((prev) => {
      if (!prev.token) return prev;
      const areas =
        patch.areas !== undefined && patch.areas !== null
          ? normalizeUserAreas(patch.areas)
          : normalizeUserAreas(prev.areas);
      const role = patch.role !== undefined && patch.role !== null ? patch.role : prev.role;
      const next = {
        token: prev.token,
        nome: patch.nome !== undefined && patch.nome !== null ? patch.nome : prev.nome,
        email: patch.email !== undefined && patch.email !== null ? patch.email : prev.email,
        role,
        photoUrl: patch.photoUrl !== undefined ? patch.photoUrl || null : prev.photoUrl,
        areas,
        activeArea: coerceActiveArea(areas, role, prev.activeArea),
      };
      const sanitized = sanitizeAuthSlice(next);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sanitized));
      return sanitized;
    });
  }, []);

  const value = useMemo(() => {
    const roleNorm = String(state.role || '').trim().toUpperCase();
    const areasArr = Array.isArray(state.areas) ? state.areas : [];
    const hasSecretariaArea = areasArr.some((a) => String(a || '').trim().toUpperCase() === 'CDL_SECRETARIA');
    const canSecretariaPortal =
      roleNorm === 'ADMIN' ||
      roleNorm === 'ROLE_ADMIN' ||
      roleNorm === 'SECRETARIA' ||
      hasSecretariaArea;
    return {
      token: state.token,
      nome: state.nome,
      email: state.email,
      role: state.role,
      photoUrl: state.photoUrl,
      areas: Array.isArray(state.areas) ? state.areas : [],
      activeArea: state.activeArea || null,
      isAuthenticated: Boolean(state.token),
      isLeader:
        state.role === 'LEADER' ||
        state.role === 'ADMIN' ||
        (state.role && String(state.role).toUpperCase().startsWith('LIDER')),
      isAdmin: roleNorm === 'ADMIN' || roleNorm === 'ROLE_ADMIN',
      canPatrimony: roleNorm === 'ADMIN' || roleNorm === 'ROLE_ADMIN' || roleNorm === 'DIRETOR_PATRIMONIO',
      canRelatoriosPage:
        roleNorm === 'ADMIN' ||
        roleNorm === 'ROLE_ADMIN' ||
        roleNorm === 'LIDER_DIACONATO' ||
        roleNorm === 'TESOUREIRO' ||
        roleNorm === 'VICE_PRESIDENTE',
      canFillCultDiaconate: roleNorm === 'ADMIN' || roleNorm === 'ROLE_ADMIN' || roleNorm === 'LIDER_DIACONATO',
      canFillTreasury: roleNorm === 'ADMIN' || roleNorm === 'ROLE_ADMIN' || roleNorm === 'TESOUREIRO',
      canSecretariaPortal,
      setActiveArea,
      mergeSessionFields,
      login,
      register,
      logout,
    };
  }, [
    state.token,
    state.nome,
    state.email,
    state.role,
    state.photoUrl,
    state.areas,
    state.activeArea,
    login,
    register,
    logout,
    setActiveArea,
    mergeSessionFields,
  ]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
