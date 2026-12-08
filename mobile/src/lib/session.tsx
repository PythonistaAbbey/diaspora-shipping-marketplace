import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { api, setToken } from './api';
import { storage } from './storage';
import type { Destination, Discount, User } from './types';

const TOKEN_KEY = 'shiphome.token';

interface Session {
  ready: boolean;
  user: User | null;
  cartCount: number;
  discount: Discount | null;
  /** Where prices are delivered to when nobody is signed in. */
  guestCountry: Destination;
  setGuestCountry: (c: Destination) => void;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (input: { name: string; email: string; password: string; country: Destination }) => Promise<void>;
  signOut: () => Promise<void>;
  refresh: () => Promise<void>;
  setCartCount: (n: number) => void;
}

const Ctx = createContext<Session | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [cartCount, setCartCount] = useState(0);
  const [discount, setDiscount] = useState<Discount | null>(null);
  const [guestCountry, setGuestCountry] = useState<Destination>('CA');

  const refresh = useCallback(async () => {
    try {
      const me = await api<{ user: User; cartCount: number; discount: Discount }>('me');
      setUser(me.user);
      setCartCount(me.cartCount);
      setDiscount(me.discount);
    } catch (e) {
      if ((e as { status?: number }).status === 401) {
        setToken(null);
        await storage.remove(TOKEN_KEY);
        setUser(null);
      }
    }
  }, []);

  useEffect(() => {
    (async () => {
      const saved = await storage.get(TOKEN_KEY);
      if (saved) {
        setToken(saved);
        await refresh();
      }
      setReady(true);
    })();
  }, [refresh]);

  const start = useCallback(
    async (r: { token: string; user: User }) => {
      setToken(r.token);
      await storage.set(TOKEN_KEY, r.token);
      setUser(r.user);
      await refresh();
    },
    [refresh],
  );

  const value = useMemo<Session>(
    () => ({
      ready,
      user,
      cartCount,
      discount,
      guestCountry,
      setGuestCountry,
      setCartCount,
      refresh,
      signIn: async (email, password) => start(await api('auth/signin', { method: 'POST', body: { email, password } })),
      signUp: async (input) => start(await api('auth/signup', { method: 'POST', body: input })),
      signOut: async () => {
        await api('auth/signout', { method: 'POST' }).catch(() => {});
        setToken(null);
        await storage.remove(TOKEN_KEY);
        setUser(null);
        setCartCount(0);
        setDiscount(null);
      },
    }),
    [ready, user, cartCount, discount, guestCountry, refresh, start],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSession() {
  const s = useContext(Ctx);
  if (!s) throw new Error('useSession must be used inside SessionProvider');
  return s;
}
