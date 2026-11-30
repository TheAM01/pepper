"use client";

import { useRouter } from "next/navigation";
import { LogOutIcon } from "@/components/ui/icons";
import { api } from "@/lib/client/api";
import { cn } from "@/lib/client/cn";
import { sidebarItemClass } from "./nav";

export function LogoutButton({ rail }: { rail: boolean }) {
  const router = useRouter();
  const logout = async () => {
    await api.post("/api/auth/logout");
    router.replace("/login");
    router.refresh();
  };
  return (
    <button type="button" onClick={logout} title="Sign out" className={cn(sidebarItemClass, rail && "md:justify-center md:px-0")}>
      <LogOutIcon className="size-[18px] shrink-0" />
      <span className={cn(rail && "md:sr-only")}>Sign out</span>
    </button>
  );
}
