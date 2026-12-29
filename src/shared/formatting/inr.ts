/**
 * Deterministic Indian Rupee formatting & parsing helpers.
 * Zero React/RN imports; avoids relying on Hermes Intl('en-IN') locale tables.
 */

export function round2(n: number): number {
  if (!Number.isFinite(n)) return 0;
  const sign = n < 0 ? -1 : 1;
  const val = (sign * Math.round((Math.abs(n) + Number.EPSILON) * 100)) / 100;
  return Object.is(val, -0) ? 0 : val;
}

export function normalizeZero(n: number): number {
  return Object.is(n, -0) || n === 0 ? 0 : n;
}

/**
 * Formats an integer string using Indian digit grouping (##,##,###).
 */
export function groupIndianDigits(intStr: string): string {
  const digits = intStr.replace(/\D/g, '');
  if (digits.length <= 3) return digits;
  const lastThree = digits.slice(-3);
  const rest = digits.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `${rest},${lastThree}`;
}

export function formatINR(value: number, decimals = 0): string {
  if (!Number.isFinite(value)) return '—';
  const d = Math.max(0, Math.min(2, Math.floor(decimals)));
  const scaled = d === 0 ? Math.round(value) : round2(value);
  const clean = normalizeZero(scaled);
  const abs = Math.abs(clean);
  const fixed = abs.toFixed(d);
  const [intPart = '0', decPart] = fixed.split('.');
  const grouped = groupIndianDigits(intPart);
  const numStr = decPart !== undefined ? `${grouped}.${decPart}` : grouped;
  return clean < 0 ? `−₹${numStr}` : `₹${numStr}`;
}

export function formatNumberIN(value: number, decimals = 0): string {
  if (!Number.isFinite(value)) return '';
  const d = Math.max(0, Math.min(2, Math.floor(decimals)));
  const abs = Math.abs(value);
  const fixed = d === 0 ? String(Math.round(abs)) : abs.toFixed(d);
  const [intPart = '0', decPart] = fixed.split('.');
  const grouped = groupIndianDigits(intPart);
  const out = decPart !== undefined ? `${grouped}.${decPart}` : grouped;
  return value < 0 ? `−${out}` : out;
}

export function formatPct(value: number, decimals = 2): string {
  if (!Number.isFinite(value)) return '—';
  const d = Math.max(0, Math.min(4, Math.floor(decimals)));
  const factor = Math.pow(10, d);
  const rounded = normalizeZero(Math.round(value * factor) / factor);
  return `${rounded.toFixed(d)}%`;
}

export function formatCompactINR(value: number): string {
  if (!Number.isFinite(value)) return '—';
  const abs = Math.abs(value);
  const sign = value < 0 ? '−' : '';
  if (abs >= 1e7) return `${sign}₹${+(abs / 1e7).toFixed(2)} Cr`;
  if (abs >= 1e5) return `${sign}₹${+(abs / 1e5).toFixed(2)} L`;
  return formatINR(value, 0);
}

/**
 * Parses INR inputs including shorthand ("₹1,25,000", "Rs. 2,500.50", "1.5L", "2 lakh", "1cr", "50k").
 */
export function parseAmountIN(value: string | number | null | undefined): number {
  if (typeof value === 'number') return Number.isFinite(value) ? value : Number.NaN;
  if (value == null) return Number.NaN;
  let s = String(value)
    .trim()
    .toLowerCase()
    .replace(/^(rs\.?|inr|₹)\s*/, '')
    .replace(/[₹,\s]/g, '');
  if (!s) return Number.NaN;
  let mult = 1;
  const m = s.match(/^(-?\d*\.?\d+)(k|l|lac|lakh|lakhs|cr|crore|crores)$/);
  if (m && m[1] !== undefined && m[2] !== undefined) {
    s = m[1];
    mult = m[2] === 'k' ? 1e3 : m[2].startsWith('l') ? 1e5 : 1e7;
  }
  if (!/^-?\d*\.?\d+$/.test(s)) return Number.NaN;
  const parsed = Number.parseFloat(s) * mult;
  return Number.isFinite(parsed) ? parsed : Number.NaN;
}
