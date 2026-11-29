import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { api } from '@/lib/api';

interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: string;
  avatar?: string;
}

interface AuthState {
  user: AuthUser | null;
  token: string | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  setUser: (user: AuthUser) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,

      login: async (email: string, password: string) => {
        const { data } = await api.post('/auth/login', { email, password });
        const { token, user } = data.data;
        if (typeof window !== 'undefined') localStorage.setItem('token', token);
        set({ user, token });
      },

      logout: () => {
        if (typeof window !== 'undefined') localStorage.removeItem('token');
        set({ user: null, token: null });
      },

      setUser: (user: AuthUser) => set({ user }),
    }),
    {
      name: 'scoreocean-auth',
      partialize: (s) => ({ user: s.user, token: s.token }),
    },
  ),
);
