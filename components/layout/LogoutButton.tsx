"use client";

import { useRouter } from "next/navigation";
import { LogOutIcon } from "@/components/ui/icons";
import { Tooltip } from "@/components/ui/Tooltip";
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
    <Tooltip side="right" content="Sign out of Pepper on this browser">
      <button type="button" onClick={logout} className={cn(sidebarItemClass, rail && "md:justify-center md:px-0")}>
        <LogOutIcon className="size-[18px] shrink-0" />
        <span className={cn(rail && "md:sr-only")}>Sign out</span>
      </button>
    </Tooltip>
  );
}
