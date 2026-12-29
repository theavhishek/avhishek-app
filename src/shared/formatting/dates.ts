/**
 * IST (Asia/Kolkata, UTC+05:30) date, lifecycle, and countdown helpers.
 * India observes UTC+05:30 all year without daylight saving time.
 */

export const IST_OFFSET_MS = 330 * 60 * 1000;
export const DAY_MS = 86_400_000;

export const MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

export const DAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
export const DAYS_LONG = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

export function isIsoDate(s: string | undefined | null): boolean {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  return !Number.isNaN(Date.parse(`${s}T00:00:00Z`));
}

export function isTimeHHMM(s: string | undefined | null): boolean {
  return typeof s === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
}

export function istParts(ms: number): {
  y: number;
  m: number;
  d: number;
  h: number;
  min: number;
} {
  const dt = new Date(ms + IST_OFFSET_MS);
  return {
    y: dt.getUTCFullYear(),
    m: dt.getUTCMonth(),
    d: dt.getUTCDate(),
    h: dt.getUTCHours(),
    min: dt.getUTCMinutes(),
  };
}

export function isoFromMsIST(ms: number): string {
  const p = istParts(ms);
  return `${p.y}-${String(p.m + 1).padStart(2, '0')}-${String(p.d).padStart(2, '0')}`;
}

export function todayIST(nowMs = Date.now()): string {
  return isoFromMsIST(nowMs);
}

export function istToEpochMs(dateIso: string, time = '00:00'): number {
  const parts = dateIso.split('-').map(Number);
  const tParts = time.split(':').map(Number);
  return (
    Date.UTC(parts[0] ?? 1970, (parts[1] ?? 1) - 1, parts[2] ?? 1, tParts[0] ?? 0, tParts[1] ?? 0) -
    IST_OFFSET_MS
  );
}

export function addDaysIso(iso: string, days: number): string {
  return new Date(Date.parse(`${iso}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

export function weekdayIso(iso: string): number {
  return new Date(`${iso}T00:00:00Z`).getUTCDay();
}

export function formatDateDisplay(iso: string | undefined | null): string {
  if (!iso || !isIsoDate(iso)) return iso || '';
  const parts = iso.split('-').map(Number);
  const mIdx = (parts[1] ?? 1) - 1;
  return `${parts[2]} ${MONTHS_SHORT[mIdx] ?? ''} ${parts[0]}`;
}

export function formatDayShort(iso: string): string {
  if (!isIsoDate(iso)) return iso;
  const parts = iso.split('-').map(Number);
  return `${parts[2]} ${MONTHS_SHORT[(parts[1] ?? 1) - 1] ?? ''}`;
}

export function formatDateRange(startIso: string, endIso: string): string {
  if (startIso === endIso) return formatDayShort(startIso);
  const sa = startIso.split('-').map(Number);
  const sb = endIso.split('-').map(Number);
  if (sa[1] === sb[1]) {
    return `${sa[2]}–${sb[2]} ${MONTHS_SHORT[(sb[1] ?? 1) - 1] ?? ''}`;
  }
  return `${formatDayShort(startIso)} – ${formatDayShort(endIso)}`;
}

export function formatCountdown(remainingMs: number): {
  d: number;
  h: string;
  m: string;
  s: string;
  compact: string;
} {
  const totalSec = Math.max(0, Math.floor(remainingMs / 1000));
  const d = Math.floor(totalSec / 86400);
  const hNum = Math.floor((totalSec % 86400) / 3600);
  const mNum = Math.floor((totalSec % 3600) / 60);
  const sNum = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  const compact =
    d > 0 ? `${d}d ${hNum}h` : hNum > 0 ? `${hNum}h ${mNum}m` : `${Math.max(1, mNum)}m`;
  return { d, h: pad(hNum), m: pad(mNum), s: pad(sNum), compact };
}

export function formatTimeAgo(isoUtc: string | null | undefined, nowMs = Date.now()): string {
  if (!isoUtc) return 'Bundled snapshot';
  const parsed = Date.parse(isoUtc);
  if (Number.isNaN(parsed)) return 'Recently';
  const diffSec = Math.max(0, Math.floor((nowMs - parsed) / 1000));
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return `${Math.floor(diffSec / 86400)}d ago`;
}

export function addMonthsIso(iso: string, k: number): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
  if (!match) return null;
  let y = Number(match[1]);
  let m = Number(match[2]) - 1 + k;
  const d = Number(match[3]);
  y += Math.floor(m / 12);
  m = ((m % 12) + 12) % 12;
  const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const dd = Math.min(d, last);
  return `${y}-${String(m + 1).padStart(2, '0')}-${String(dd).padStart(2, '0')}`;
}
