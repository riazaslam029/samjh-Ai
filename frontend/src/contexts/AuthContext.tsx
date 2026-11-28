import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, getStoredToken, setStoredToken } from '@/services/api';
import { useTheme } from '@/contexts/ThemeContext';
import type { User } from '@/types/api';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (payload: {
    email: string;
    full_name: string;
    password: string;
    academic_level?: string;
  }) => Promise<User>;
  loginDemo: () => Promise<User>;
  logout: () => void;
  updateProfile: (payload: Partial<User>) => Promise<User>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(() => Boolean(getStoredToken()));
  const { setMode } = useTheme();

  const refreshUser = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const me = await api.me();
      setUser(me);
    } catch {
      setStoredToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await api.login({ email, password });
      setStoredToken(res.access_token);
      setUser(res.user);
      if (res.user.theme_preference) {
        setMode(res.user.theme_preference);
      }
      return res.user;
    },
    [setMode]
  );

  const register = useCallback(
    async (payload: {
      email: string;
      full_name: string;
      password: string;
      academic_level?: string;
    }) => {
      const res = await api.register(payload);
      setStoredToken(res.access_token);
      setUser(res.user);
      return res.user;
    },
    []
  );

  const loginDemo = useCallback(async () => {
    const res = await api.demoLogin();
    setStoredToken(res.access_token);
    setUser(res.user);
    return res.user;
  }, []);

  const logout = useCallback(() => {
    setStoredToken(null);
    setUser(null);
  }, []);

  const updateProfile = useCallback(
    async (payload: Partial<User>) => {
      const updated = await api.updateMe(payload);
      setUser(updated);
      if (payload.theme_preference) {
        setMode(payload.theme_preference);
      }
      return updated;
    },
    [setMode]
  );

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated: Boolean(user),
      login,
      register,
      loginDemo,
      logout,
      updateProfile,
      refreshUser,
    }),
    [user, loading, login, register, loginDemo, logout, updateProfile, refreshUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
