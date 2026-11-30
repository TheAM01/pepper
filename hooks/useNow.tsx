"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

/**
 * A single shared 1-second clock for all live timers.
 * `null` until mounted, so server and client markup match.
 */
const NowContext = createContext<Date | null>(null);

export function NowProvider({ children }: { children: ReactNode }) {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);

  return <NowContext.Provider value={now}>{children}</NowContext.Provider>;
}

export function useNow(): Date | null {
  return useContext(NowContext);
}
