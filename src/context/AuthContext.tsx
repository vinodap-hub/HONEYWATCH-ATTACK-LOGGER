import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { User } from '@/types';
import { supabase } from '@/lib/supabase';

interface AuthCtx {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
}

const Ctx = createContext<AuthCtx>(null!);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      (async () => {
        if (session) {
          setToken(session.access_token);
          const meta = session.user.user_metadata ?? {};
          setUser({
            id: parseInt(session.user.id.slice(0, 8), 16) || 0,
            name: meta.name ?? session.user.email?.split('@')[0] ?? 'Analyst',
            email: session.user.email ?? '',
            created_at: session.user.created_at ?? new Date().toISOString(),
          });
        } else {
          setToken(null);
          setUser(null);
        }
        setLoading(false);
      })();
    });

    // Resolve any existing session on mount
    (async () => {
      const { data } = await supabase.auth.getSession();
      if (data.session) {
        setToken(data.session.access_token);
        const meta = data.session.user.user_metadata ?? {};
        setUser({
          id: parseInt(data.session.user.id.slice(0, 8), 16) || 0,
          name: meta.name ?? data.session.user.email?.split('@')[0] ?? 'Analyst',
          email: data.session.user.email ?? '',
          created_at: data.session.user.created_at ?? new Date().toISOString(),
        });
      }
      setLoading(false);
    })();

    return () => sub.subscription.unsubscribe();
  }, []);

  const value = useMemo<AuthCtx>(
    () => ({
      user,
      token,
      loading,
      async login(email, password) {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      },
      async register(name, email, password) {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { name } },
        });
        if (error) throw error;
      },
      logout() {
        supabase.auth.signOut();
        setToken(null);
        setUser(null);
      },
    }),
    [user, token, loading],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
