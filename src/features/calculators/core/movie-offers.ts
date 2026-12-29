/**
 * Pure TypeScript movie offer evaluator & savings calculator ported from
 * avhishek.in's `assets/movie-offers-core.js` (zero React/RN imports).
 */

import {
  DAYS_LONG,
  DAYS_SHORT,
  addDaysIso,
  formatDateDisplay,
  todayIST,
  weekdayIso,
} from '../../../shared/formatting/dates.ts';
import { formatINR } from '../../../shared/formatting/inr.ts';

export interface MovieOffer {
  id: string;
  platform: string;
  issuer: string;
  cards: string[];
  cardType: string;
  network?: string;
  kind: 'bogo' | 'percent' | 'flat' | 'free' | 'cashback' | 'rewards' | 'voucher' | string;
  category?: string[];
  benefit: string;
  percent?: number | null;
  flat?: number | null;
  capTicket?: number | null;
  capTxn?: number | null;
  monthCap?: number | null;
  freeTickets?: number | null;
  minTickets?: number | null;
  minAmount?: number | null;
  uses?: { count: number; per: string } | null;
  limitText?: string | null;
  days?: number[] | null;
  bookDays?: number[] | null;
  tiers?: { freeTickets: number; spend: number }[];
  spend?: { text: string } | null;
  cinemas?: string | null;
  channel?: string | null;
  bins?: string[];
  conflict?: boolean;
  code?: string | null;
  terms?: string | null;
  scope?: string | null;
  start?: string | null;
  end?: string | null;
  status: string;
  verified?: string | null;
  source?: { url: string; type?: string };
}

export interface MovieEvaluation {
  offer: MovieOffer;
  total: number;
  discount: number | null;
  payable: number;
  pctSaved: number;
  instant: boolean;
  eligible: boolean;
  reason: string | null;
  conditional: boolean;
  conditions: string[];
}

export const MOVIE_KINDS: Record<string, string> = {
  bogo: 'Buy 1 Get 1',
  percent: '% off',
  flat: 'Flat off',
  free: 'Free tickets',
  cashback: 'Cashback',
  rewards: 'Reward points',
  voucher: 'Voucher',
};

const INSTANT = new Set(['bogo', 'percent', 'flat', 'free']);
const PER: Record<string, string> = {
  month: 'a month',
  'billing-cycle': 'a billing cycle',
  quarter: 'a quarter',
  'half-year': 'every 6 months',
  year: 'a year',
  campaign: 'in the offer period',
};

export function effectiveMovieStatus(o: MovieOffer, today = todayIST()): string {
  if (o.status === 'expired' || (o.end && o.end < today)) return 'expired';
  if (o.start && o.start > today) return 'upcoming';
  return o.status;
}

export function isMovieChecked(status: string): boolean {
  return status === 'verified' || status === 'app';
}

export function isMovieEndingSoon(o: MovieOffer, today = todayIST()): boolean {
  return Boolean(o.end && o.end >= today && o.end <= addDaysIso(today, 30));
}

export function movieDaysText(days: number[] | null | undefined): string | null {
  if (!days?.length || days.length === 7) return null;
  const s = [...days].sort((a, b) => a - b).join(',');
  if (s === '0,6') return 'Sat and Sun';
  if (s === '1,2,3,4,5') return 'Mon to Fri';
  if (days.length === 1) return `${DAYS_LONG[days[0] ?? 0]}s`;
  return days.map((d) => DAYS_SHORT[d] ?? '').join(', ');
}

export function movieUsesText(o: MovieOffer): string | null {
  if (o.uses) {
    const { count, per } = o.uses;
    if (o.kind === 'free' && count === 1 && per !== 'campaign') {
      const n = o.tiers?.length
        ? Math.max(...o.tiers.map((t) => t.freeTickets))
        : o.freeTickets || 1;
      return `Up to ${n} free ticket${n > 1 ? 's' : ''} ${PER[per] || per}`;
    }
    if (per === 'campaign') {
      return count === 1 ? 'Once in the offer period' : `${count} times in the offer period`;
    }
    const word = count === 1 ? 'Once' : count === 2 ? 'Twice' : `${count} times`;
    return `${word} ${PER[per] || per}`;
  }
  return o.limitText || null;
}

export function movieMaxPerBooking(o: MovieOffer): number | null {
  if (o.kind === 'flat') return o.flat ?? null;
  if (o.kind === 'free') return o.capTicket != null ? o.capTicket * (o.freeTickets || 1) : null;
  if (o.capTxn != null) return o.capTxn;
  if (o.monthCap != null && (o.kind === 'percent' || o.kind === 'cashback')) return o.monthCap;
  if (o.kind === 'bogo' && o.capTicket != null) return o.capTicket * (o.freeTickets || 1);
  return null;
}

export function movieHeadline(o: MovieOffer): string | null {
  const max = movieMaxPerBooking(o);
  switch (o.kind) {
    case 'bogo':
      if (o.capTicket != null && o.capTxn == null && (o.freeTickets || 1) > 1) {
        return `Up to ${formatINR(o.capTicket)} off a free ticket`;
      }
      return max != null ? `Up to ${formatINR(max)} off` : '1 ticket free';
    case 'percent':
      return o.percent != null ? `${o.percent}% off` : null;
    case 'flat':
      return o.flat != null ? `${formatINR(o.flat)} off` : null;
    case 'free': {
      const n = o.tiers?.length
        ? Math.max(...o.tiers.map((t) => t.freeTickets))
        : o.freeTickets || 1;
      return `${n} free ticket${n > 1 ? 's' : ''}`;
    }
    case 'cashback':
      return o.percent != null
        ? `${o.percent}% back`
        : o.capTxn != null
          ? `Up to ${formatINR(o.capTxn)} back`
          : null;
    default:
      return null;
  }
}

export function evaluateMovieOffer(
  o: MovieOffer,
  booking: {
    price: number;
    tickets: number;
    platform?: string;
    category?: string;
    date?: string;
    today?: string;
  },
): MovieEvaluation | null {
  const {
    price,
    tickets,
    platform = '',
    date = '',
    category = 'movies',
    today = todayIST(),
  } = booking;
  if (platform && o.platform !== platform) return null;
  if (category && !(o.category || ['movies']).includes(category)) return null;
  if (o.scope === 'welcome') return null;
  const day = date || today;
  const st = effectiveMovieStatus(o, day);
  if (!isMovieChecked(st)) return null;
  if (o.start && o.start > day) return null;

  const total = price * tickets;
  const out: MovieEvaluation = {
    offer: o,
    total,
    discount: 0,
    payable: total,
    pctSaved: 0,
    instant: INSTANT.has(o.kind),
    eligible: true,
    reason: null,
    conditional: false,
    conditions: [],
  };
  const no = (reason: string): MovieEvaluation => ({ ...out, eligible: false, reason });

  if (o.days?.length && o.days.length < 7) {
    if (date && !o.days.includes(weekdayIso(date))) return no(`Only ${movieDaysText(o.days)}`);
    if (!date) out.conditions.push(`Only ${movieDaysText(o.days)}`);
  }
  if (o.bookDays?.length && o.bookDays.length < 7) {
    out.conditions.push(`Book on ${movieDaysText(o.bookDays)} only`);
  }
  if (o.minTickets && tickets < o.minTickets) {
    return no(`Needs ${o.minTickets} tickets in one booking`);
  }
  if (o.minAmount && total < o.minAmount) {
    return no(`Booking must be at least ${formatINR(o.minAmount)}`);
  }

  let d: number | null = null;
  switch (o.kind) {
    case 'bogo': {
      const free = Math.min(o.freeTickets || 1, Math.floor(tickets / 2));
      if (free < 1) return no('Needs 2 tickets in one booking');
      d = free * price;
      if (o.capTicket != null) d = Math.min(d, free * o.capTicket);
      if (o.capTxn != null) d = Math.min(d, o.capTxn);
      if (o.capTicket == null && o.capTxn == null) {
        out.conditional = true;
        out.conditions.push('No cap on the free ticket stated in terms');
      }
      break;
    }
    case 'percent':
      if (o.percent == null) return no('Discount % not stated');
      d = (total * o.percent) / 100;
      if (o.capTxn != null) d = Math.min(d, o.capTxn);
      if (o.monthCap != null) d = Math.min(d, o.monthCap);
      if (o.capTxn == null && o.monthCap == null) {
        out.conditions.push('No cap stated in terms');
      }
      break;
    case 'flat':
      if (o.flat == null) return no('Amount not stated');
      d = Math.min(o.flat, total);
      break;
    case 'free': {
      let n = o.freeTickets || 1;
      if (o.tiers?.length) n = Math.max(...o.tiers.map((t) => t.freeTickets));
      n = Math.min(n, tickets);
      d = n * (o.capTicket != null ? Math.min(price, o.capTicket) : price);
      if (
        o.tiers?.length &&
        o.tiers.length > 1 &&
        n > Math.min(...o.tiers.map((t) => t.freeTickets))
      ) {
        const t = o.tiers.find((x) => x.freeTickets >= n);
        if (t) out.conditions.push(`${n} free tickets need ${formatINR(t.spend)} spend`);
      }
      break;
    }
    case 'cashback':
      if (o.percent == null) {
        d = null;
        break;
      }
      d = (total * o.percent) / 100;
      if (o.capTxn != null) d = Math.min(d, o.capTxn);
      if (o.monthCap != null) d = Math.min(d, o.monthCap);
      break;
    default:
      d = null;
  }

  if (d == null) {
    out.discount = null;
    out.payable = total;
    out.conditions.push('Value cannot be computed from stated terms');
  } else {
    out.discount = Math.round(d);
    out.payable = out.instant ? total - out.discount : total;
    out.pctSaved = total > 0 ? (out.discount / total) * 100 : 0;
  }
  if (o.spend) {
    out.conditional = true;
    out.conditions.unshift(`Needs spend: ${o.spend.text}`);
  }
  const u = movieUsesText(o);
  if (u) out.conditions.push(u);
  if (o.cinemas) out.conditions.push(o.cinemas);
  if (o.channel === 'online') out.conditions.push('Online bookings only');
  if (o.channel === 'counter') out.conditions.push('At the cinema counter only');
  if (o.bins?.length || (o.terms && /BIN/.test(o.terms))) {
    out.conditional = true;
    out.conditions.push('Only selected card BIN ranges');
  }
  if (o.conflict) {
    out.conditional = true;
    out.conditions.push('Terms conflict — verify official T&Cs');
  }
  if (!out.instant) {
    out.conditions.push(
      o.kind === 'cashback' ? 'Paid back later as cashback' : 'Earned as reward points',
    );
  }
  if (o.end) out.conditions.push(`Valid till ${formatDateDisplay(o.end)}`);
  return out;
}

export function rankMovieEvaluations(evals: MovieEvaluation[]): MovieEvaluation[] {
  return [...evals].sort((a, b) => {
    if (a.eligible !== b.eligible) return a.eligible ? -1 : 1;
    if (a.instant !== b.instant) return a.instant ? -1 : 1;
    const da = a.discount ?? -1;
    const db = b.discount ?? -1;
    if (db !== da) return db - da;
    if (a.conditional !== b.conditional) return a.conditional ? 1 : -1;
    return a.offer.id.localeCompare(b.offer.id);
  });
}
