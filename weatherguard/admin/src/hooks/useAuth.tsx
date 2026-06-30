import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { getMe } from '../lib/api';

export interface User {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  status: 'pending' | 'approved' | 'rejected';
  isAdmin: boolean;
  provider: string;
  telegramChatId?: string;
  telegramUsername?: string;
  location?: string;
  alertsEnabled: boolean;
  createdAt: string;
}

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  refresh: () => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  loading: true,
  refresh: async () => {},
  logout: () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const token = localStorage.getItem('wg_token');
    if (!token) { setLoading(false); return; }
    try {
      const data = await getMe();
      setUser(data);
    } catch {
      localStorage.removeItem('wg_token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const logout = () => {
    localStorage.removeItem('wg_token');
    setUser(null);
    window.location.href = '/login';
  };

  return (
    <AuthContext.Provider value={{ user, loading, refresh, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
