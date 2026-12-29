/**
 * Pure TypeScript transaction charges engine ported from avhishek.in's
 * `assets/tx-charges-core.js` (zero React/RN imports).
 */

import { todayIST } from '../../../shared/formatting/dates.ts';
import { formatINR, round2 } from '../../../shared/formatting/inr.ts';

export interface TxRule {
  id?: string;
  issuer: string;
  category: string;
  status: string;
  calculator_enabled?: boolean;
  trigger_operator?: 'all' | 'gt' | 'gte' | string;
  threshold_inr?: number | null;
  period?: string;
  fee_basis?: string;
  rate_pct?: number | null;
  fixed_fee_inr?: number | null;
  minimum_fee_inr?: number | null;
  maximum_fee_inr?: number | null;
  maximum_fee_scope?: string | null;
  gst_pct?: number | null;
  effective_from?: string | null;
  eligible_cards?: string[];
  excluded_cards?: string[];
  calculator_requirements?: string[];
  notes?: string;
  source_urls?: string[];
  conditions?: { operator: string; threshold_inr: number; period: string }[];
}

export interface TxCategoryMeta {
  label: string;
  plural: string;
  noun: string;
  hint: string;
}

export interface TxComputeResult {
  kind: string;
  fee: number | null;
  gst: number | null;
  total: number | null;
  aggregate?: boolean;
  gstPct?: number;
  periodTotal?: number;
  periodFee?: number;
  priorFee?: number;
  periodGst?: number;
  crossedNow?: boolean;
  capped?: boolean;
  atMinimum?: boolean;
  limit?: number;
  used?: number;
  maxFree?: number;
  headroom?: number;
  over?: boolean;
}

const AGG = new Set(['billing_cycle', 'calendar_month']);
const NO_NUMBER: Record<string, string> = {
  no_separate_fee_listed: 'not_listed',
  partial_basis: 'unclear',
  cap_conflict: 'conflict',
  future_pending_confirmation: 'upcoming',
  requires_credit_limit: 'needs_limit',
};

export const TX_REASONS: Record<string, string> = {
  not_listed: 'Not listed',
  unclear: 'Can’t estimate',
  needs_list: 'Can’t estimate',
  conflict: 'Sources disagree',
  upcoming: 'Not started yet',
  needs_limit: 'Needs your credit limit',
  unmapped: 'Not checked for this card',
};

function prevMonth(rule: TxRule): boolean {
  return (rule.calculator_requirements || []).includes(
    'transaction_amounts_in_previous_calendar_month',
  );
}

function triggered(rule: TxRule, x: number): boolean {
  if (!(x > 0)) return false;
  const t = rule.threshold_inr || 0;
  if (rule.trigger_operator === 'all') return true;
  if (rule.trigger_operator === 'gte') return x >= t;
  if (rule.trigger_operator === 'gt') return x > t;
  return false;
}

function clampFee(rule: TxRule, fee: number): number {
  let out = fee;
  if (rule.minimum_fee_inr != null && out < rule.minimum_fee_inr) out = rule.minimum_fee_inr;
  if (rule.maximum_fee_inr != null && out > rule.maximum_fee_inr) out = rule.maximum_fee_inr;
  return out;
}

function feeOn(rule: TxRule, base: number): number {
  if (!triggered(rule, base)) return 0;
  if (rule.fee_basis === 'fixed_transaction') return rule.fixed_fee_inr || 0;
  const chargeable =
    rule.fee_basis === 'excess' ? Math.max(0, base - (rule.threshold_inr || 0)) : base;
  if (!(chargeable > 0)) return 0;
  return clampFee(rule, (chargeable * (rule.rate_pct || 0)) / 100);
}

export function isAggregateRule(rule: TxRule | null | undefined): boolean {
  return Boolean(rule?.period && AGG.has(rule.period));
}

export function txBlocker(rule: TxRule | null | undefined, today = todayIST()): string | null {
  if (!rule) return 'unmapped';
  if (rule.status === 'explicit_no_fee') return null;
  if (NO_NUMBER[rule.status]) return NO_NUMBER[rule.status]!;
  if (rule.effective_from && today && rule.effective_from > today) return 'upcoming';
  if (prevMonth(rule)) return 'needs_list';
  if (!rule.calculator_enabled) return 'unclear';
  if (rule.period === 'hybrid' || rule.period === 'unknown') return 'unclear';
  if (
    !rule.fee_basis ||
    !['full_transaction', 'full_aggregate', 'excess', 'fixed_transaction'].includes(rule.fee_basis)
  ) {
    return 'unclear';
  }
  if (
    rule.maximum_fee_scope === 'transaction' &&
    isAggregateRule(rule) &&
    rule.fee_basis !== 'excess' &&
    rule.maximum_fee_inr != null
  ) {
    return 'unclear';
  }
  return null;
}

export function computeTxCharge(
  rule: TxRule | null | undefined,
  input: { amount?: number; prior?: number; today?: string } = {},
): TxComputeResult {
  const amount = Math.max(0, Number(input.amount) || 0);
  const prior = Math.max(0, Number(input.prior) || 0);
  const why = txBlocker(rule, input.today);
  if (why || !rule) return { kind: why || 'unmapped', fee: null, gst: null, total: null };
  if (rule.status === 'explicit_no_fee') return { kind: 'exempt', fee: 0, gst: 0, total: 0 };

  const gstPct = rule.gst_pct == null ? 18 : rule.gst_pct;
  const aggregate = isAggregateRule(rule);
  let fee = 0;
  const out: TxComputeResult = { kind: 'free', fee: 0, gst: 0, total: 0, aggregate, gstPct };

  if (aggregate) {
    const before = feeOn(rule, prior);
    const after = feeOn(rule, prior + amount);
    fee = after - before;
    out.periodTotal = prior + amount;
    out.periodFee = round2(after);
    out.priorFee = round2(before);
    out.periodGst = round2((after * gstPct) / 100);
    out.crossedNow = rule.fee_basis !== 'excess' && before === 0 && after > 0 && prior > 0;
  } else {
    fee = feeOn(rule, amount);
  }
  fee = round2(fee);
  const gst = round2((fee * gstPct) / 100);
  out.fee = fee;
  out.gst = gst;
  out.total = round2(fee + gst);
  out.kind = fee > 0 ? 'fee' : 'free';
  out.capped =
    rule.maximum_fee_inr != null &&
    fee > 0 &&
    Math.abs((aggregate ? (out.periodFee ?? fee) : fee) - rule.maximum_fee_inr) < 0.005;
  out.atMinimum =
    rule.minimum_fee_inr != null && fee > 0 && Math.abs(fee - rule.minimum_fee_inr) < 0.005;

  if (rule.trigger_operator !== 'all' && rule.threshold_inr) {
    const t = rule.threshold_inr;
    const maxFree = rule.trigger_operator === 'gte' ? t - 1 : t;
    const used = aggregate ? prior + amount : amount;
    out.limit = t;
    out.used = used;
    out.maxFree = maxFree;
    out.headroom = Math.max(0, maxFree - used);
    out.over = used > maxFree;
  }
  return out;
}

export function resolveTxRule(
  rules: Record<string, TxRule> | TxRule[],
  issuer: string,
  card: string | null,
  category: string,
  today = todayIST(),
): { rule: TxRule | null; upcoming: TxRule | null } {
  const all = Array.isArray(rules) ? rules : Object.values(rules);
  const list = all.filter((r) => r.issuer === issuer && r.category === category);
  const current = list.filter(
    (r) =>
      !(r.effective_from && today && r.effective_from > today) &&
      r.status !== 'future_pending_confirmation',
  );
  const upcoming = list.filter((r) => !current.includes(r));

  const pick = (pool: TxRule[]): TxRule | null => {
    if (card) {
      const specific = pool.find((r) => (r.eligible_cards || []).includes(card));
      if (specific) return specific;
    }
    return (
      pool.find(
        (g) =>
          !(g.eligible_cards || []).length && !(card && (g.excluded_cards || []).includes(card)),
      ) ?? null
    );
  };
  return { rule: pick(current), upcoming: pick(upcoming) };
}

function shortRupee(n: number): string {
  if (n >= 100000 && n % 100000 === 0) return `₹${n / 100000} lakh`;
  return formatINR(n, Math.round(n) === n ? 0 : 2);
}

export function txRateText(rule: TxRule): string {
  if (rule.fee_basis === 'fixed_transaction')
    return `${formatINR(rule.fixed_fee_inr || 0, 0)} flat`;
  if (rule.rate_pct == null) return '';
  return `${Number(rule.rate_pct)}%`;
}

export function txSentence(rule: TxRule | null | undefined, cat?: TxCategoryMeta): string {
  const plural = cat?.plural || 'these payments';
  const noun = cat?.noun || 'payment';
  if (!rule) return `Terms not checked for ${plural}. That is not the same as zero fee.`;
  if (rule.status === 'explicit_no_fee') return `No fee on ${plural} for this card per bank terms.`;
  if (rule.status === 'no_separate_fee_listed') {
    return `No separate fee for ${plural} is listed in the bank schedule — verify on the payment screen.`;
  }
  const rate = txRateText(rule);
  const t = rule.threshold_inr || 0;
  const cap =
    rule.maximum_fee_inr != null
      ? ` Capped at ${formatINR(rule.maximum_fee_inr, 0)}${
          rule.maximum_fee_scope === 'calendar_month' ? ' a month.' : ' a payment.'
        }`
      : '';
  const min = rule.minimum_fee_inr != null ? ` Min fee ${formatINR(rule.minimum_fee_inr, 0)}.` : '';
  const gt =
    rule.trigger_operator === 'gte' ? `${shortRupee(t)} or more` : `more than ${shortRupee(t)}`;
  const pw =
    rule.period === 'billing_cycle'
      ? 'billing cycle'
      : rule.period === 'calendar_month'
        ? 'calendar month'
        : '';

  if (rule.trigger_operator === 'all') {
    return `${rate} on every ${noun}.${min}${cap}`;
  }
  if (rule.period === 'transaction') {
    return `${rate} of the whole payment when a single ${noun} is ${gt}.${min}${cap}`;
  }
  if (pw) {
    if (rule.fee_basis === 'excess') {
      return `${rate} on the part above ${shortRupee(t)} once ${plural} in a ${pw} exceed ${shortRupee(t)}.${min}${cap}`;
    }
    if (rule.fee_basis === 'full_aggregate_per_transaction_cap') {
      return `${rate} on each ${noun} in a calendar month once the month exceeds ${shortRupee(t)}.${min}${cap}`;
    }
    if (rule.fee_basis === 'full_aggregate') {
      return `${rate} on all ${plural} in the ${pw} once they reach ${gt}.${min}${cap}`;
    }
    return `${rate} once ${plural} in a ${pw} reach ${gt}.${min}${cap}`;
  }
  return `${rate} when ${gt}.${min}${cap}`;
}
