/**
 * Pure TypeScript daily deals helpers ported from avhishek.in's
 * `assets/deals-core.js` (zero React/RN imports).
 */

import {
  addDaysIso,
  isIsoDate,
  isTimeHHMM,
  istToEpochMs,
} from '../../../shared/formatting/dates.ts';
import { formatINR } from '../../../shared/formatting/inr.ts';

export interface DealItem {
  brand: string;
  discount?: number;
  flat?: number;
  text?: string;
  value?: number;
  cap?: number;
  min?: number;
  note?: string;
  use?: string;
  limit?: string;
  validity?: string;
  soldOut?: boolean;
  ends?: string;
  kind?: 'off' | 'cashback';
  best?: boolean;
  logo?: string;
  cat?: string;
}

export interface DealDrop {
  id?: string;
  source: 'cred' | 'slice' | string;
  date: string;
  starts?: string;
  ends?: string;
  note?: string;
  deals: DealItem[];
}

export const DEAL_SOURCES: Record<
  string,
  {
    name: string;
    program: string;
    cadence: string;
    days: number;
    kind: 'off' | 'cashback';
    app: string;
  }
> = {
  cred: {
    name: 'CRED',
    program: 'Deal of the Day',
    cadence: 'Daily',
    days: 1,
    kind: 'off',
    app: 'https://app.cred.club/spQx/uj5s193e',
  },
  slice: {
    name: 'slice',
    program: 'Spark',
    cadence: 'Weekly',
    days: 7,
    kind: 'cashback',
    app: 'https://slice.bank.in/t?c=voDr9ya&ic=ABHIS1430853',
  },
};

const PINNED = ['amazon', 'amazon-pay', 'flipkart'];
const BEST_AT: Record<string, number> = { amazon: 3, 'amazon-pay': 2, flipkart: 5 };

function normalizeSlug(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/&/g, ' and ')
    .replace(/['’.]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function dealBrandSlug(deal: DealItem): string {
  if (deal.logo) return deal.logo;
  const raw = deal.brand.toLowerCase().trim();
  if (raw.includes('amazon pay')) return 'amazon-pay';
  if (raw.includes('amazon')) return 'amazon';
  if (raw.includes('flipkart')) return 'flipkart';
  return normalizeSlug(deal.brand);
}

function parseWhen(v: string | undefined, date: string): { date: string; time: string } | null {
  if (!v) return null;
  const t = v.trim();
  if (isTimeHHMM(t)) return { date, time: t };
  const m = t.match(/^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2})$/);
  return m && m[1] && m[2] && isIsoDate(m[1]) && isTimeHHMM(m[2])
    ? { date: m[1], time: m[2] }
    : null;
}

export function dropWindowMs(drop: DealDrop): { start: number; end: number } {
  const s = parseWhen(drop.starts, drop.date) || { date: drop.date, time: '00:00' };
  const days = DEAL_SOURCES[drop.source]?.days ?? 1;
  const e = parseWhen(drop.ends, drop.date) || {
    date: addDaysIso(drop.date, days - 1),
    time: '23:59',
  };
  return {
    start: istToEpochMs(s.date, s.time),
    end: istToEpochMs(e.date, e.time) + (e.time === '23:59' ? 59_000 : 0),
  };
}

export function dealEndMs(deal: DealItem, drop: DealDrop): number {
  const e = parseWhen(deal.ends, drop.date);
  return e
    ? istToEpochMs(e.date, e.time) + (e.time === '23:59' ? 59_000 : 0)
    : dropWindowMs(drop).end;
}

export function isDealLive(deal: DealItem, drop: DealDrop, nowMs: number): boolean {
  return !deal.soldOut && dealEndMs(deal, drop) > nowMs;
}

export function dropStatus(drop: DealDrop, nowMs: number): 'upcoming' | 'live' | 'ended' {
  const { start, end } = dropWindowMs(drop);
  if (nowMs < start) return 'upcoming';
  if (nowMs >= end) return 'ended';
  return drop.deals.some((d) => !d.soldOut && dealEndMs(d, drop) > nowMs) ? 'live' : 'ended';
}

export function dealFigure(deal: DealItem, drop: DealDrop): { big: string; small: string } {
  const kind = deal.kind || DEAL_SOURCES[drop.source]?.kind || 'off';
  const word = kind === 'cashback' ? 'cashback' : 'off';
  if (deal.discount != null) {
    const numStr = Number.isInteger(deal.discount)
      ? String(deal.discount)
      : String(+deal.discount.toFixed(2));
    return { big: `${numStr}%`, small: word };
  }
  if (deal.flat != null) return { big: formatINR(deal.flat, 0), small: word };
  return { big: deal.text || '', small: '' };
}

export function isBestDeal(deal: DealItem, drop: DealDrop): boolean {
  if (deal.best === true) return true;
  if (drop.source !== 'cred') return false;
  const slug = dealBrandSlug(deal);
  const threshold = BEST_AT[slug];
  return threshold !== undefined && deal.discount != null && deal.discount >= threshold;
}

export function rankDropDeals(drop: DealDrop, nowMs: number): DealItem[] {
  const score = (d: DealItem) => {
    const pinIdx = drop.source === 'cred' ? PINNED.indexOf(dealBrandSlug(d)) : -1;
    return (
      (isDealLive(d, drop, nowMs) ? 0 : 1_000_000) +
      (pinIdx >= 0
        ? pinIdx - 100_000
        : -(d.discount != null ? d.discount * 100 : d.flat != null ? d.flat / 10 : 0))
    );
  };
  return drop.deals
    .map((d, i) => ({ d, i }))
    .sort((a, b) => score(a.d) - score(b.d) || a.i - b.i)
    .map((x) => x.d);
}
