"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Account, Role } from "@/lib/domain/types";
import { ACCOUNTS } from "@/lib/data/seed";

export const PORTAL_HOME: Record<Role, string> = {
  trainee: "/trainee", office: "/office", authority: "/authority", inspector: "/inspector",
};

interface Session {
  accountId: string | null;
  signIn: (id: string) => void;
  signOut: () => void;
}

export const useSession = create<Session>()(persist((set) => ({
  accountId: null,
  signIn: (accountId) => set({ accountId }),
  signOut: () => set({ accountId: null }),
}), { name: "bunyan-session-v1" }));

export const useAccount = (): Account | undefined => {
  const id = useSession((s) => s.accountId);
  return ACCOUNTS.find((a) => a.id === id);
};

/** Fixed clock for rules so the data reads the same on every screen. Pages pass this to lib/domain. */
export const appNow = () => new Date();
