"use client";

import { create } from "zustand";
import { getSession, logout as authLogout } from "./auth";
import type { User } from "./types";

interface SessionState {
  user: User | null;
  expiresAt: string | null;
  hydrated: boolean;
  hydrating: boolean;
  hydrate: () => Promise<User | null>;
  setSessionUser: (user: User, expiresAt: string) => void;
  clearSession: () => void;
  signOut: () => Promise<void>;
}

export const useSession = create<SessionState>((set, get) => ({
  user: null,
  expiresAt: null,
  hydrated: false,
  hydrating: false,

  hydrate: async () => {
    if (get().hydrating) return get().user;
    set({ hydrating: true });
    try {
      const session = await getSession();
      if (session) {
        set({
          user: session.user,
          expiresAt: session.expires_at,
          hydrated: true,
          hydrating: false,
        });
        return session.user;
      }
      set({ user: null, expiresAt: null, hydrated: true, hydrating: false });
      return null;
    } catch {
      set({ user: null, expiresAt: null, hydrated: true, hydrating: false });
      return null;
    }
  },

  setSessionUser: (user, expiresAt) => {
    set({ user, expiresAt, hydrated: true, hydrating: false });
  },

  clearSession: () => {
    set({ user: null, expiresAt: null, hydrated: true, hydrating: false });
  },

  signOut: async () => {
    await authLogout();
    set({ user: null, expiresAt: null, hydrated: true, hydrating: false });
  },
}));
