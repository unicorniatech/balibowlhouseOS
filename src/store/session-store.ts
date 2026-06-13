"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { demoUsers, hasPermission, type AppRole, type PermissionKey } from "@/lib/authz/permissions";

type SessionState = {
  activeUserId: string;
  setActiveUserId: (userId: string) => void;
};

export const useSessionStore = create<SessionState>()(
  persist(
    (set) => ({
      activeUserId: "user_owner_mock",
      setActiveUserId: (activeUserId) => set({ activeUserId }),
    }),
    { name: "balibowlhouse.session.phase4b" },
  ),
);

export function useActiveSession() {
  const activeUserId = useSessionStore((state) => state.activeUserId);
  const user = demoUsers.find((item) => item.id === activeUserId) ?? demoUsers[0];
  return {
    user,
    role: user.role as AppRole,
    can: (permission: PermissionKey) => hasPermission(user.role, permission),
  };
}
