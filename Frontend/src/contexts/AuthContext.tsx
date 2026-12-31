import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import * as authService from '@/services/authService';
import { readToken, writeToken } from '@/services/session';
import type { User } from '@/types';

interface AuthState {
  user: User | null;
  loading: boolean; // đang khôi phục phiên khi tải trang
  login: (identifier: string, password: string) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = readToken();

    if (!token) {
      setLoading(false);
      return;
    }

    let cancelled = false;

    authService.restoreSession(token).then((restoredUser) => {
      if (cancelled) return;

      if (!restoredUser) {
        writeToken(null);
      }

      setUser(restoredUser);
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (identifier: string, password: string) => {
    const result = await authService.login(identifier, password);
    writeToken(result.token);
    setUser(result.user);
  }, []);

  const logout = useCallback(() => {
    authService.logout();
    writeToken(null);
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    const token = readToken();

    if (!token) {
      setUser(null);
      return;
    }

    const restoredUser = await authService.restoreSession(token);

    if (!restoredUser) {
      writeToken(null);
    }

    setUser(restoredUser);
  }, []);

  const value = useMemo(
    () => ({ user, loading, login, logout, refreshUser }),
    [user, loading, login, logout, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth phải được dùng bên trong <AuthProvider>');
  }

  return context;
}
