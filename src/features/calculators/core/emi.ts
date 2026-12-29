/**
 * Pure TypeScript EMI calculation engine ported faithfully from avhishek.in's
 * `assets/emi-core.js` (zero React/RN imports).
 *
 * Parity rules:
 * - Monetary postings rounded to paise (2 decimals), half away from zero with EPSILON guard.
 * - Card EMIs default to whole-rupee rounding (final installment absorbs rounding).
 * - GST applies to interest and fees only, never principal.
 */

import { formatDateDisplay, addMonthsIso } from '../../../shared/formatting/dates.ts';
import {
  formatINR,
  formatNumberIN,
  formatPct,
  parseAmountIN,
  round2,
} from '../../../shared/formatting/inr.ts';

export const MAX_MONTHS = 600;
export const NO_COST_MODES = ['regular', 'upfront', 'cashback', 'lowcost', 'custom'] as const;
export type NoCostMode = (typeof NO_COST_MODES)[number];
export type FeeMode = 'upfront' | 'deducted' | 'financed';
export type InterestMethod = 'reducing' | 'flat';

export interface FeeSpec {
  type?: 'none' | 'waived' | 'fixed' | 'percent';
  value?: number;
  min?: number;
  max?: number;
  exact?: boolean;
  byTenure?: Record<string, number>;
  note?: string;
}

export interface ExtraCharge {
  label: string;
  amount: number;
  gst?: boolean;
}

export interface PrepaymentItem {
  month: number;
  amount: number;
}

export interface RateChangeItem {
  month: number;
  rate: number;
}

export interface AmortizationRow {
  month: number;
  date: string | null;
  opening: number;
  emi: number;
  interest: number;
  principal: number;
  extra: number;
  gst: number;
  closing: number;
  rate: number;
}

export interface AmortizationResult {
  rows: AmortizationRow[];
  emi: number;
  totalInterest: number;
  totalPrincipal: number;
  totalExtra: number;
  totalGst: number;
  months: number;
  finalBalance: number;
  notes: string[];
}

export interface LoanInput {
  principal: number;
  annualRate: number;
  years?: number;
  months?: number;
  totalMonths?: number;
  method?: InterestMethod;
  fee?: FeeSpec;
  feeGst?: boolean;
  gstRate?: number;
  feeMode?: FeeMode;
  charges?: ExtraCharge[];
  startDate?: string;
}

export interface LoanSuccess {
  ok: true;
  months: number;
  principal: number;
  financedPrincipal: number;
  emi: number;
  schedule: AmortizationResult;
  totalInterest: number;
  fee: number;
  feeGst: number;
  charges: { label: string; amount: number; gst: number }[];
  chargesBase: number;
  chargesGst: number;
  upfrontCharges: number;
  totalRepayment: number;
  totalEmiPaid: number;
  borrowingCost: number;
  netDisbursed: number;
  feeMode: FeeMode;
  apr: number;
  effectiveAnnual: number;
  equivalentReducingRate: number;
  finalBalance: number;
}

export type LoanResult = LoanSuccess | { ok: false; errors: Record<string, string> };

export interface NoCostInput {
  price: number;
  merchantDiscount?: number;
  merchantDiscountOnFull?: boolean;
  bankDiscountEmi?: number;
  bankDiscountFull?: number;
  coupon?: number;
  couponOnFull?: boolean;
  downPayment?: number;
  surcharge?: number;
  cashbackLater?: number;
  cashbackReceived?: boolean;
  cashbackMonth?: number;
  fullRewards?: number;
  mode?: NoCostMode;
  months: number;
  annualRate: number;
  subsidyPct?: number;
  customUpfront?: number;
  customCashback?: number;
  fee?: FeeSpec;
  feeGst?: boolean;
  gstRate?: number;
  gstOnInterest?: boolean;
  interestGstRate?: number;
  roundEmi?: 'rupee' | 'paise';
}

export interface NoCostSuccess {
  ok: true;
  mode: NoCostMode;
  months: number;
  annualRate: number;
  price: number;
  discounts: { merchant: number; bankEmi: number; coupon: number; bankFull: number };
  downPayment: number;
  surcharge: number;
  emiBase: number;
  upfrontSubsidy: number;
  bookingPrincipal: number;
  emi: number;
  lastEmi: number;
  schedule: AmortizationResult;
  interest: number;
  interestGst: number;
  interestSubsidy: number;
  interestCashback: number;
  fee: number;
  feeGst: number;
  otherCashback: number;
  cashbacks: number;
  cashbackPending: boolean;
  totalEmis: number;
  totalPaid: number;
  effectiveCost: number;
  fullPay: number;
  fullRewards: number;
  fullNet: number;
  difference: number;
  apr: number;
  fullSubsidy: number;
}

export type NoCostResult = NoCostSuccess | { ok: false; errors: Record<string, string> };

function num(v: unknown, fallback = 0): number {
  const n = typeof v === 'number' ? v : Number.parseFloat(String(v));
  return Number.isFinite(n) ? n : fallback;
}

function clamp(n: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, n));
}

export {
  round2,
  parseAmountIN as parseAmount,
  formatINR,
  formatNumberIN as formatNumber,
  formatPct,
  formatDateDisplay as formatDate,
  addMonthsIso as addMonths,
};

export function tenureMonths(years?: number, months?: number): number {
  return Math.max(0, Math.floor(num(years))) * 12 + Math.max(0, Math.floor(num(months)));
}

export function emiFactor(annualRate: number, n: number): number {
  const r = num(annualRate) / 1200;
  if (n <= 0) return Number.NaN;
  if (r === 0) return 1 / n;
  const g = Math.pow(1 + r, n);
  return (r * g) / (g - 1);
}

export function calcEmi(principal: number, annualRate: number, n: number): number {
  if (!(principal > 0) || !(n > 0)) return 0;
  return principal * emiFactor(annualRate, n);
}

export function nper(balance: number, annualRate: number, payment: number): number {
  const r = num(annualRate) / 1200;
  if (!(payment > 0) || !(balance > 0)) return Number.NaN;
  if (r === 0) return Math.ceil(balance / payment - 1e-9);
  const x = 1 - (balance * r) / payment;
  if (x <= 0) return Number.NaN;
  const m = -Math.log(x) / Math.log(1 + r);
  return Math.abs(m - Math.round(m)) < 0.02 ? Math.round(m) : Math.ceil(m);
}

export function irrMonthly(flows: number[]): number {
  const npv = (r: number) => {
    let v = 0;
    for (let i = 0; i < flows.length; i++) {
      v += (flows[i] ?? 0) / Math.pow(1 + r, i);
    }
    return v;
  };
  let lo = -0.99;
  let hi = 1;
  const flo = npv(lo);
  const fhi = npv(hi);
  if (!Number.isFinite(flo) || !Number.isFinite(fhi) || flo * fhi > 0) {
    let prev = npv(-0.5);
    let prevR = -0.5;
    let found = false;
    for (let s = -0.49; s <= 2; s += 0.01) {
      const cur = npv(s);
      if (prev * cur <= 0) {
        lo = prevR;
        hi = s;
        found = true;
        break;
      }
      prev = cur;
      prevR = s;
    }
    if (!found) return Number.NaN;
  }
  for (let k = 0; k < 200; k++) {
    const mid = (lo + hi) / 2;
    const fm = npv(mid);
    if (Math.abs(fm) < 1e-9) return mid;
    if (npv(lo) * fm < 0) hi = mid;
    else lo = mid;
  }
  return (lo + hi) / 2;
}

export function annualCost(flows: number[]): { apr: number; effective: number } {
  const r = irrMonthly(flows);
  if (!Number.isFinite(r)) return { apr: Number.NaN, effective: Number.NaN };
  return { apr: r * 1200, effective: (Math.pow(1 + r, 12) - 1) * 100 };
}

export function feeAmount(spec: FeeSpec | undefined, base: number): number {
  if (!spec || spec.type === 'none' || spec.type === 'waived') return 0;
  let fee = spec.type === 'percent' ? (num(base) * num(spec.value)) / 100 : num(spec.value);
  const min = spec.min;
  const max = spec.max;
  if (min !== undefined && Number.isFinite(min) && min > 0) fee = Math.max(fee, min);
  if (max !== undefined && Number.isFinite(max) && max > 0) fee = Math.min(fee, max);
  return round2(Math.max(0, fee));
}

export function gstOn(amount: number, rate: number): number {
  return round2((num(amount) * num(rate)) / 100);
}

export function validateLoan(input: {
  principal: number;
  annualRate: number;
  months: number;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  const P = num(input.principal, Number.NaN);
  if (!(P > 0)) errors.principal = 'Enter a loan amount above ₹0.';
  else if (P > 1e11) errors.principal = 'Enter a loan amount below ₹10,000 crore.';
  const rate = num(input.annualRate, Number.NaN);
  if (!Number.isFinite(rate) || rate < 0)
    errors.annualRate = 'Enter an interest rate of 0% or more.';
  else if (rate > 60) errors.annualRate = 'Enter a rate of 60% a year or less.';
  const n = num(input.months, Number.NaN);
  if (!(n >= 1)) errors.months = 'Tenure must be at least 1 month.';
  else if (n > MAX_MONTHS) errors.months = 'Tenure can be at most 50 years.';
  return errors;
}

export function amortize(opts: {
  principal: number;
  annualRate: number;
  months: number;
  method?: InterestMethod;
  roundEmi?: 'paise' | 'rupee';
  startDate?: string;
  prepayments?: PrepaymentItem[];
  recurring?: { amount: number; fromMonth: number };
  strategy?: 'tenure' | 'emi';
  rateChanges?: RateChangeItem[];
  ratePolicy?: 'tenure' | 'emi';
  gstOnInterest?: number;
}): AmortizationResult {
  const P = round2(num(opts.principal));
  let n = Math.floor(num(opts.months));
  const method = opts.method === 'flat' ? 'flat' : 'reducing';
  const roundTo = opts.roundEmi === 'rupee' ? 0 : 2;
  const gstRate = num(opts.gstOnInterest);
  const notes: string[] = [];
  const rows: AmortizationRow[] = [];
  if (!(P > 0) || !(n >= 1)) {
    return {
      rows,
      emi: 0,
      totalInterest: 0,
      totalPrincipal: 0,
      totalExtra: 0,
      totalGst: 0,
      months: 0,
      finalBalance: P > 0 ? P : 0,
      notes,
    };
  }
  n = Math.min(n, MAX_MONTHS);
  const rEmi = (v: number) => (roundTo === 0 ? Math.round(v) : round2(v));

  if (method === 'flat') {
    const totalFlatInterest = round2(P * (num(opts.annualRate) / 100) * (n / 12));
    const perInterest = round2(totalFlatInterest / n);
    const perPrincipal = round2(P / n);
    let bal = P;
    let intLeft = totalFlatInterest;
    const fe = rEmi(perInterest + perPrincipal);
    let tg = 0;
    for (let k = 1; k <= n; k++) {
      const last = k === n;
      const interest = last ? round2(intLeft) : perInterest;
      const principal = last ? bal : perPrincipal;
      const g = gstRate ? gstOn(interest, gstRate) : 0;
      tg += g;
      rows.push({
        month: k,
        date: opts.startDate ? addMonthsIso(opts.startDate, k - 1) : null,
        opening: bal,
        emi: round2(interest + principal),
        interest,
        principal,
        extra: 0,
        gst: g,
        closing: round2(bal - principal),
        rate: num(opts.annualRate),
      });
      bal = round2(bal - principal);
      intLeft = round2(intLeft - interest);
    }
    return {
      rows,
      emi: fe,
      totalInterest: totalFlatInterest,
      totalPrincipal: P,
      totalExtra: 0,
      totalGst: round2(tg),
      months: n,
      finalBalance: 0,
      notes,
    };
  }

  let rate = num(opts.annualRate);
  const prepay: Record<number, number> = {};
  for (const p of opts.prepayments || []) {
    const m = Math.floor(num(p.month));
    const a = num(p.amount);
    if (m >= 1 && a > 0) prepay[m] = (prepay[m] || 0) + a;
  }
  const rec =
    opts.recurring && num(opts.recurring.amount) > 0
      ? {
          amount: num(opts.recurring.amount),
          from: Math.max(1, Math.floor(num(opts.recurring.fromMonth, 1))),
        }
      : null;
  const changes: Record<number, number> = {};
  for (const c of opts.rateChanges || []) {
    const m = Math.floor(num(c.month));
    const r = num(c.rate, Number.NaN);
    if (m >= 1 && Number.isFinite(r) && r >= 0) changes[m] = r;
  }
  const strategy = opts.strategy === 'emi' ? 'emi' : 'tenure';
  const ratePolicy = opts.ratePolicy === 'emi' ? 'emi' : 'tenure';

  let plannedEnd = n;
  let residual = 0;
  const setResidual = (annual: number, months: number) => {
    const unit = roundTo === 0 ? 0.5 : 0.005;
    const rr = annual / 1200;
    residual = (rr === 0 ? unit * months : (unit * (Math.pow(1 + rr, months) - 1)) / rr) + 0.01;
  };
  let curEmi = rEmi(calcEmi(P, rate, n));
  setResidual(rate, n);
  const firstEmi = curEmi;
  let balance = P;
  let totI = 0;
  let totP = 0;
  let totX = 0;
  let totG = 0;
  let month = 0;
  let bumped = false;

  while (balance > 0.004 && month < MAX_MONTHS) {
    month += 1;
    const changeRate = changes[month];
    if (changeRate !== undefined && changeRate !== rate) {
      if (ratePolicy === 'emi') {
        const left = nper(balance, rate, curEmi);
        const remaining = Number.isFinite(left)
          ? Math.max(1, left)
          : Math.max(1, plannedEnd - month + 1);
        plannedEnd = month + remaining - 1;
        curEmi = rEmi(calcEmi(balance, changeRate, remaining));
        setResidual(changeRate, remaining);
      }
      rate = changeRate;
    }
    const r = rate / 1200;
    const interest = round2(balance * r);
    if (curEmi <= interest && interest > 0) {
      curEmi = rEmi(calcEmi(balance, rate, Math.max(1, plannedEnd - month + 1)));
      if (curEmi <= interest) curEmi = rEmi(calcEmi(balance, rate, 1));
      bumped = true;
    }
    let principalPart = round2(curEmi - interest);
    let payment = curEmi;
    if (principalPart >= balance || (month >= plannedEnd && balance - principalPart <= residual)) {
      principalPart = balance;
      payment = round2(balance + interest);
    }
    const afterEmi = round2(balance - principalPart);
    let extra = 0;
    const want = (prepay[month] || 0) + (rec && month >= rec.from ? rec.amount : 0);
    if (want > 0 && afterEmi > 0) extra = round2(Math.min(want, afterEmi));
    const closing = round2(afterEmi - extra);
    const g = gstRate ? gstOn(interest, gstRate) : 0;
    rows.push({
      month,
      date: opts.startDate ? addMonthsIso(opts.startDate, month - 1) : null,
      opening: balance,
      emi: payment,
      interest,
      principal: principalPart,
      extra,
      gst: g,
      closing,
      rate,
    });
    totI += interest;
    totP += principalPart;
    totX += extra;
    totG += g;
    balance = closing;
    if (extra > 0 && strategy === 'emi' && balance > 0) {
      curEmi = rEmi(calcEmi(balance, rate, Math.max(1, plannedEnd - month)));
      setResidual(rate, Math.max(1, plannedEnd - month));
    }
  }
  if (bumped) notes.push('emi-raised');
  if (month >= MAX_MONTHS && balance > 0.004) notes.push('not-repaid');
  return {
    rows,
    emi: firstEmi,
    totalInterest: round2(totI),
    totalPrincipal: round2(totP),
    totalExtra: round2(totX),
    totalGst: round2(totG),
    months: rows.length,
    finalBalance: round2(balance),
    notes,
  };
}

export function calculateLoan(input: LoanInput): LoanResult {
  const P = round2(num(input.principal));
  const n =
    input.totalMonths !== undefined
      ? Math.floor(num(input.totalMonths))
      : tenureMonths(input.years, input.months);
  const rate = num(input.annualRate);
  const errors = validateLoan({ principal: P, annualRate: rate, months: n });
  if (Object.keys(errors).length) return { ok: false, errors };
  const gstRate = num(input.gstRate, 18);
  const fee = feeAmount(input.fee, P);
  const feeGst = input.feeGst ? gstOn(fee, gstRate) : 0;
  const charges = (input.charges || [])
    .filter((c) => num(c.amount) > 0)
    .map((c) => {
      const a = round2(num(c.amount));
      return { label: c.label, amount: a, gst: c.gst ? gstOn(a, gstRate) : 0 };
    });
  const chargesBase = round2(charges.reduce((s, c) => s + c.amount, 0));
  const chargesGst = round2(charges.reduce((s, c) => s + c.gst, 0));
  const upfront = round2(fee + feeGst + chargesBase + chargesGst);
  const feeMode: FeeMode = input.feeMode || 'upfront';
  const financed = feeMode === 'financed' ? round2(P + upfront) : P;

  const sched = amortize({
    principal: financed,
    annualRate: rate,
    months: n,
    method: input.method,
    startDate: input.startDate,
  });
  const totalEmi = round2(sched.rows.reduce((s, r) => s + r.emi, 0));
  const netDisbursed = feeMode === 'deducted' ? round2(P - upfront) : P;
  const paidUpfront = feeMode === 'upfront' ? upfront : 0;
  const flows = [round2(netDisbursed - paidUpfront), ...sched.rows.map((r) => -r.emi)];
  const cost = annualCost(flows);
  const equivalentReducing =
    input.method === 'flat' ? annualCost([financed, ...sched.rows.map((r) => -r.emi)]).apr : rate;

  return {
    ok: true,
    months: n,
    principal: P,
    financedPrincipal: financed,
    emi: sched.emi,
    schedule: sched,
    totalInterest: sched.totalInterest,
    fee,
    feeGst,
    charges,
    chargesBase,
    chargesGst,
    upfrontCharges: upfront,
    totalRepayment: round2(totalEmi + (feeMode === 'financed' ? 0 : upfront)),
    totalEmiPaid: totalEmi,
    borrowingCost: round2(totalEmi + (feeMode === 'financed' ? 0 : upfront) - P),
    netDisbursed,
    feeMode,
    apr: cost.apr,
    effectiveAnnual: cost.effective,
    equivalentReducingRate: equivalentReducing,
    finalBalance: sched.finalBalance,
  };
}

export function prepaymentPlan(input: {
  principal: number;
  annualRate: number;
  months: number;
  startDate?: string;
  prepayments?: PrepaymentItem[];
  recurring?: { amount: number; fromMonth: number };
  strategy?: 'tenure' | 'emi';
  rateChanges?: RateChangeItem[];
  ratePolicy?: 'tenure' | 'emi';
  prepaymentCharge?: { type?: 'percent' | 'fixed' | 'none'; value?: number; gst?: boolean };
  gstRate?: number;
}) {
  const base = {
    principal: input.principal,
    annualRate: input.annualRate,
    months: input.months,
    startDate: input.startDate,
  };
  const original = amortize(base);
  const adjusted = amortize({
    ...base,
    prepayments: input.prepayments,
    recurring: input.recurring,
    strategy: input.strategy,
    rateChanges: input.rateChanges,
    ratePolicy: input.ratePolicy,
  });
  const gstRate = num(input.gstRate, 18);
  let charge = 0;
  const spec = input.prepaymentCharge || {};
  if (spec.type === 'percent') {
    const pmonths: Record<number, boolean> = {};
    for (const p of input.prepayments || []) pmonths[Math.floor(num(p.month))] = true;
    for (const r of adjusted.rows) {
      if (pmonths[r.month]) {
        const recurringPart =
          input.recurring &&
          num(input.recurring.amount) > 0 &&
          r.month >= num(input.recurring.fromMonth, 1)
            ? num(input.recurring.amount)
            : 0;
        charge += (Math.max(0, r.extra - recurringPart) * num(spec.value)) / 100;
      }
    }
    charge = round2(charge);
  } else if (spec.type === 'fixed') {
    charge = round2(num(spec.value));
  }
  const chargeGst = spec.gst ? gstOn(charge, gstRate) : 0;
  const interestSaved = round2(original.totalInterest - adjusted.totalInterest);
  const lastO = original.rows[original.rows.length - 1];
  const lastA = adjusted.rows[adjusted.rows.length - 1];
  let newEmi = adjusted.emi;
  for (let i = 0; i < adjusted.rows.length - 1; i++) {
    if ((adjusted.rows[i]?.extra ?? 0) > 0) {
      newEmi = adjusted.rows[i + 1]?.emi ?? adjusted.emi;
      break;
    }
  }
  return {
    original,
    adjusted,
    originalPayoff: lastO?.date ?? null,
    newPayoff: lastA?.date ?? null,
    originalMonths: original.months,
    newMonths: adjusted.months,
    monthsSaved: original.months - adjusted.months,
    interestSaved,
    charges: round2(charge + chargeGst),
    chargeBase: charge,
    chargeGst,
    netSavings: round2(interestSaved - charge - chargeGst),
    newEmi,
    lastEmi: lastA?.emi ?? 0,
  };
}

export function calculateNoCostEmi(input: NoCostInput): NoCostResult {
  const errors: Record<string, string> = {};
  const price = round2(num(input.price));
  const n = Math.floor(num(input.months));
  const rate = num(input.annualRate, Number.NaN);
  if (!(price > 0)) errors.price = 'Enter the product’s selling price.';
  if (!(n >= 1)) errors.months = 'Pick a tenure of at least 1 month.';
  else if (n > 60) errors.months = 'Card EMIs run up to 60 months here.';
  if (!Number.isFinite(rate) || rate < 0)
    errors.annualRate = 'Enter the interest rate shown at checkout (0% or more).';
  else if (rate > 60) errors.annualRate = 'Enter a rate of 60% a year or less.';

  const mode: NoCostMode =
    input.mode && (NO_COST_MODES as readonly string[]).includes(input.mode)
      ? input.mode
      : 'regular';

  const merchantDisc = round2(Math.max(0, num(input.merchantDiscount)));
  const bankEmi = round2(Math.max(0, num(input.bankDiscountEmi)));
  const bankFull = round2(Math.max(0, num(input.bankDiscountFull)));
  const coupon = round2(Math.max(0, num(input.coupon)));
  const down = round2(Math.max(0, num(input.downPayment)));
  const surcharge = round2(Math.max(0, num(input.surcharge)));
  const later = round2(Math.max(0, num(input.cashbackLater)));
  const rewards = round2(Math.max(0, num(input.fullRewards)));
  const onFullM = input.merchantDiscountOnFull !== false;
  const onFullC = input.couponOnFull !== false;

  const emiBase = round2(price - merchantDisc - bankEmi - coupon - down);
  if (!errors.price && emiBase <= 0) {
    errors.discounts = 'Discounts and down payment leave nothing to convert to EMI.';
  }
  if (Object.keys(errors).length) return { ok: false, errors };

  const factor = emiFactor(rate, n);
  const roundTo = input.roundEmi === 'paise' ? 'paise' : 'rupee';
  const fullSubsidy = round2(emiBase - emiBase / (n * factor));
  let upfrontSubsidy = 0;
  let interestCashback = 0;
  if (mode === 'upfront') upfrontSubsidy = fullSubsidy;
  else if (mode === 'lowcost') {
    upfrontSubsidy = round2((fullSubsidy * clamp(num(input.subsidyPct), 0, 100)) / 100);
  } else if (mode === 'custom') {
    upfrontSubsidy = round2(clamp(num(input.customUpfront), 0, emiBase - 0.01));
    interestCashback = round2(Math.max(0, num(input.customCashback)));
  }
  const booking = round2(emiBase - upfrontSubsidy);
  const interestGstRate = input.gstOnInterest === false ? 0 : num(input.interestGstRate, 18);
  const sched = amortize({
    principal: booking,
    annualRate: rate,
    months: n,
    roundEmi: roundTo,
    gstOnInterest: interestGstRate,
  });
  if (mode === 'cashback') interestCashback = sched.totalInterest;

  const feeBase = feeAmount(input.fee, booking);
  const feeGst = input.feeGst === false ? 0 : gstOn(feeBase, num(input.gstRate, 18));
  const totalEmis = round2(sched.rows.reduce((s, r) => s + r.emi, 0));
  const paidUpfront = round2(down + surcharge);
  const totalPaid = round2(paidUpfront + totalEmis + sched.totalGst + feeBase + feeGst);
  const cashbacks = round2(interestCashback + later);
  const cashbackPending = input.cashbackReceived === false;
  const effective = round2(totalPaid - (cashbackPending ? 0 : cashbacks));

  const fullPay = round2(price - (onFullM ? merchantDisc : 0) - (onFullC ? coupon : 0) - bankFull);
  const fullNet = round2(fullPay - rewards);
  const diff = round2(effective - fullNet);

  const flows = [round2(fullNet - paidUpfront - feeBase - feeGst)];
  for (const r of sched.rows) flows.push(-(r.emi + r.gst));
  if (!cashbackPending && cashbacks > 0) {
    const cbMonth = Math.min(n, Math.max(1, Math.round(num(input.cashbackMonth, 3))));
    flows[cbMonth] = (flows[cbMonth] ?? 0) + cashbacks;
  }
  const cost = annualCost(flows);

  return {
    ok: true,
    mode,
    months: n,
    annualRate: rate,
    price,
    discounts: { merchant: merchantDisc, bankEmi, coupon, bankFull },
    downPayment: down,
    surcharge,
    emiBase,
    upfrontSubsidy,
    bookingPrincipal: booking,
    emi: sched.emi,
    lastEmi: sched.rows[sched.rows.length - 1]?.emi ?? 0,
    schedule: sched,
    interest: sched.totalInterest,
    interestGst: sched.totalGst,
    interestSubsidy: round2(upfrontSubsidy + interestCashback),
    interestCashback,
    fee: feeBase,
    feeGst,
    otherCashback: later,
    cashbacks,
    cashbackPending,
    totalEmis,
    totalPaid,
    effectiveCost: effective,
    fullPay,
    fullRewards: rewards,
    fullNet,
    difference: diff,
    apr: cost.apr,
    fullSubsidy,
  };
}

export function noCostVerdict(
  res: NoCostResult,
  opts?: { unverified?: boolean },
): {
  kind: 'invalid' | 'insufficient' | 'same' | 'cheaper' | 'extra' | 'costlier';
  amount: number;
} {
  if (!res.ok) return { kind: 'invalid', amount: 0 };
  const d = res.difference;
  if (opts?.unverified) return { kind: 'insufficient', amount: d };
  if (Math.abs(d) <= 1) return { kind: 'same', amount: 0 };
  if (d < 0) return { kind: 'cheaper', amount: -d };
  if (
    res.mode === 'upfront' ||
    res.mode === 'cashback' ||
    res.mode === 'lowcost' ||
    res.interestSubsidy > 0
  ) {
    return { kind: 'extra', amount: d };
  }
  return { kind: 'costlier', amount: d };
}

export interface EmiIssuerProgram {
  name: string;
  status: string;
  tenures?: number[];
  rates?: Record<string, number>;
  fee?: FeeSpec;
  rateNote?: string;
  rewards?: string;
  validFrom?: string;
  validTo?: string;
  verifiedOn?: string;
  source?: { url: string; title: string };
}

export function emiRuleStatus(
  rule: EmiIssuerProgram | undefined,
  todayIso?: string,
): 'verified' | 'partial' | 'expired' | 'upcoming' | 'unverified' {
  if (!rule) return 'unverified';
  const today = todayIso || new Date().toISOString().slice(0, 10);
  if (rule.validTo && rule.validTo < today) return 'expired';
  if (rule.validFrom && rule.validFrom > today) return 'upcoming';
  if (!rule.verifiedOn || !rule.source) return 'unverified';
  return rule.status === 'partial'
    ? 'partial'
    : rule.status === 'verified'
      ? 'verified'
      : 'unverified';
}

export function emiRuleTerms(
  rule: EmiIssuerProgram | undefined,
  months: number,
  todayIso?: string,
) {
  const status = emiRuleStatus(rule, todayIso);
  let rate: number | null = null;
  let fee: FeeSpec | null = null;
  let tenureSupported: boolean | null = null;
  if ((status !== 'verified' && status !== 'partial') || !rule) {
    return { status, rate, fee, tenureSupported };
  }
  if (rule.tenures?.length) tenureSupported = rule.tenures.includes(months);
  if (rule.rates) {
    const r = rule.rates[String(months)] ?? rule.rates.all;
    if (typeof r === 'number' && tenureSupported !== false) rate = r;
  }
  if (rule.fee) {
    if (rule.fee.byTenure) {
      const f = rule.fee.byTenure[String(months)];
      if (typeof f === 'number' && tenureSupported !== false) {
        fee = { type: f === 0 ? 'none' : 'fixed', value: f };
      }
    } else if (rule.fee.type && rule.fee.exact !== false) {
      fee = { type: rule.fee.type, value: rule.fee.value, min: rule.fee.min, max: rule.fee.max };
    }
  }
  return { status, rate, fee, tenureSupported };
}
