"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/client/cn";

export type TooltipSide = "top" | "bottom" | "right";

type Props = {
  content: ReactNode;
  side?: TooltipSide;
  children: ReactNode;
};

const OPEN_DELAY_MS = 350;
const GAP = 8;
const EDGE = 8;

type Position = { left: number; top: number };

function anchorPosition(rect: DOMRect, side: TooltipSide): Position {
  switch (side) {
    case "bottom":
      return { left: rect.left + rect.width / 2, top: rect.bottom + GAP };
    case "right":
      return { left: rect.right + GAP, top: rect.top + rect.height / 2 };
    default:
      return { left: rect.left + rect.width / 2, top: rect.top - GAP };
  }
}

const TRANSFORM: Record<TooltipSide, string> = {
  top: "-translate-x-1/2 -translate-y-full",
  bottom: "-translate-x-1/2",
  right: "-translate-y-1/2",
};

/**
 * Hover/focus tooltip. The wrapper is `display: contents`, so it doesn't
 * affect layout; the bubble is portalled to <body> with fixed positioning so
 * scroll containers and overflow-hidden cards never clip it.
 */
export function Tooltip({ content, side = "top", children }: Props) {
  const anchorRef = useRef<HTMLSpanElement>(null);
  const bubbleRef = useRef<HTMLDivElement>(null);
  const timer = useRef<number | null>(null);
  const [position, setPosition] = useState<Position | null>(null);
  const [nudge, setNudge] = useState(0);

  const clearTimer = () => {
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = null;
  };

  const show = () => {
    clearTimer();
    timer.current = window.setTimeout(() => {
      const target = anchorRef.current?.firstElementChild;
      if (!target) return;
      setNudge(0);
      setPosition(anchorPosition(target.getBoundingClientRect(), side));
    }, OPEN_DELAY_MS);
  };

  const hide = () => {
    clearTimer();
    setPosition(null);
  };

  // Keep the bubble inside the viewport horizontally.
  useLayoutEffect(() => {
    const bubble = bubbleRef.current;
    if (!position || !bubble) return;
    const rect = bubble.getBoundingClientRect();
    if (rect.left < EDGE) setNudge(EDGE - rect.left);
    else if (rect.right > window.innerWidth - EDGE) setNudge(window.innerWidth - EDGE - rect.right);
  }, [position]);

  // Hide on scroll/resize: the anchor may have moved.
  useEffect(() => {
    if (!position) return;
    const close = () => setPosition(null);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [position]);

  useEffect(() => clearTimer, []);

  return (
    <span
      ref={anchorRef}
      className="contents"
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={hide}
      onPointerDown={hide}
      onKeyDown={(e) => e.key === "Escape" && hide()}
    >
      {children}
      {position &&
        createPortal(
          <div
            ref={bubbleRef}
            role="tooltip"
            style={{ left: position.left + nudge, top: position.top }}
            className={cn(
              "pointer-events-none fixed z-[100] max-w-64 animate-scale-in rounded-lg bg-foreground px-2.5 py-1.5 text-xs font-medium leading-snug text-background shadow-popover",
              TRANSFORM[side],
            )}
          >
            {content}
          </div>,
          document.body,
        )}
    </span>
  );
}

/** Wraps `children` in a Tooltip only when `content` is given. */
export function MaybeTooltip({ content, side, children }: { content?: ReactNode; side?: TooltipSide; children: ReactNode }) {
  return content ? (
    <Tooltip content={content} side={side}>
      {children}
    </Tooltip>
  ) : (
    children
  );
}
