"use client";
import { useSyncExternalStore } from "react";

/** True after the first client render, so persisted state (localStorage) never causes a hydration mismatch. */
export function useHydrated() {
  return useSyncExternalStore(() => () => {}, () => true, () => false);
}
