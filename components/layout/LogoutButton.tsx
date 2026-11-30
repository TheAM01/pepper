"use client";

import { useRouter } from "next/navigation";
import { api } from "@/lib/client/api";

export function LogoutButton() {
  const router = useRouter();
  const logout = async () => {
    await api.post("/api/auth/logout");
    router.replace("/login");
    router.refresh();
  };
  return (
    <button type="button" onClick={logout} className="text-sm text-muted hover:text-fg">
      Log out
    </button>
  );
}
