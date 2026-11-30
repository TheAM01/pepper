export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;

const pad = (n: number) => String(n).padStart(2, "0");

/** "1:02:03" or "02:03" — for live timers. */
export function formatClock(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

/** "3h 05m", "42m", "0m" — for summaries. */
export function formatDuration(ms: number): string {
  const totalMinutes = Math.max(0, Math.floor(ms / MINUTE));
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (h === 0) return `${m}m`;
  return `${h}h ${pad(m)}m`;
}

/** Days/hours/minutes for long countdowns: "2d 4h", "3h 12m", "8m". */
export function formatCountdown(ms: number): string {
  const totalMinutes = Math.max(0, Math.ceil(ms / MINUTE));
  const d = Math.floor(totalMinutes / 1440);
  const h = Math.floor((totalMinutes % 1440) / 60);
  const m = totalMinutes % 60;
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${pad(m)}m`;
  return `${m}m`;
}

/**
 * Parses free-form duration input into ms.
 * Accepts "90", "90m", "1.5h", "1h30", "1h 30m", "2:15". Bare numbers are minutes.
 */
export function parseDurationInput(input: string): number | null {
  const value = input.trim().toLowerCase();
  if (!value) return null;

  const clock = value.match(/^(\d{1,2}):(\d{2})$/);
  if (clock) return Number(clock[1]) * HOUR + Number(clock[2]) * MINUTE;

  if (/^\d+(\.\d+)?$/.test(value)) return Math.round(Number(value) * MINUTE);

  const match = value.match(/^(?:(\d+(?:\.\d+)?)\s*h)?\s*(?:(\d+)\s*m?)?$/);
  if (!match || (!match[1] && !match[2])) return null;
  const ms = Number(match[1] ?? 0) * HOUR + Number(match[2] ?? 0) * MINUTE;
  return ms > 0 ? Math.round(ms) : null;
}
