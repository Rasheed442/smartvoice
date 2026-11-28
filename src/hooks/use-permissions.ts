"use client";

import { useSyncExternalStore } from "react";

/*
 * Lightweight role gate for admin actions.
 *
 * The login response stores the user object in localStorage["smartvoice_user"]
 * (see login/page.tsx). Roles that should only be able to VIEW data are listed
 * below; everything else — including a missing/unknown role — is treated as
 * allowed so existing behaviour is preserved until the backend confirms the
 * exact role names.
 */

const VIEW_ONLY_ROLES = new Set([
  "VIEWER",
  "VIEW_ONLY",
  "READ_ONLY",
  "READONLY",
  "ANALYST",
  "GUEST",
  "AUDITOR",
]);

function subscribe() {
  return () => {};
}

function getRoleSnapshot(): string | null {
  try {
    const raw = localStorage.getItem("smartvoice_user");
    if (!raw) return null;
    return (JSON.parse(raw) as { role?: string }).role ?? null;
  } catch {
    return null;
  }
}

function getServerSnapshot(): string | null {
  return null;
}

export function useAdminRole(): string | null {
  return useSyncExternalStore(subscribe, getRoleSnapshot, getServerSnapshot);
}

/** True when the signed-in admin may perform mutating actions. */
export function useCanMutate(): boolean {
  const role = useAdminRole();
  if (!role) return true; // unknown/missing role -> fail open
  return !VIEW_ONLY_ROLES.has(role.trim().toUpperCase());
}
