import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { fetchProfile, loginRequest, registerRequest } from '../api/auth';
import { ApiError } from '../api/client';
import { User } from '../types';

const STORAGE_KEY = 'eventbook.session';

export interface AuthContextValue {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

interface StoredSession {
  user: User;
  token: string;
}

function readStoredSession(): StoredSession | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredSession;
    if (!parsed.token || !parsed.user?.id || !parsed.user.email) return null;
    return parsed;
  } catch {
    return null;
  }
}

function persistSession(session: StoredSession | null) {
  if (!session) {
    localStorage.removeItem(STORAGE_KEY);
    return;
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => readStoredSession()?.user ?? null);
  const [token, setToken] = useState<string | null>(() => readStoredSession()?.token ?? null);
  const isLoading = false;

  const logout = useCallback(() => {
    setUser(null);
    setToken(null);
    persistSession(null);
  }, []);

  const applySession = useCallback((nextUser: User, nextToken: string) => {
    setUser(nextUser);
    setToken(nextToken);
    persistSession({ user: nextUser, token: nextToken });
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      const result = await loginRequest(email, password);
      applySession(result.user, result.token);
    },
    [applySession],
  );

  const register = useCallback(
    async (name: string, email: string, password: string) => {
      const result = await registerRequest(name, email, password);
      applySession(result.user, result.token);
    },
    [applySession],
  );

  useEffect(() => {
    if (!token) return;
    let ignore = false;
    fetchProfile(token)
      .then((result) => {
        if (ignore) return;
        setUser(result.user);
        persistSession({ user: result.user, token });
      })
      .catch((error: unknown) => {
        if (ignore) return;
        if (error instanceof ApiError && error.status === 401) logout();
      });
    return () => {
      ignore = true;
    };
  }, [token, logout]);

  const value = useMemo<AuthContextValue>(
    () => ({ user, token, isLoading, login, register, logout }),
    [user, token, isLoading, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
