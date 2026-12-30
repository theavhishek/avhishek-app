/**
 * Pure TypeScript per-card reward calculators ported from avhishek.in's
 * verified review scripts (`assets/*-calc.js`, zero React/RN imports).
 */

import { formatINR } from '../../../shared/formatting/inr.ts';

export interface CardCalcField {
  key: string;
  label: string;
  hint?: string;
  defaultValue: number;
}

export interface CardCalcPreset {
  label: string;
  values: Record<string, number>;
}

export interface CardCalcPool {
  label: string;
  used: number;
  cap: number;
  note: string;
  tone: 'accent' | 'success' | 'warning' | 'danger';
}

export interface CardCalcResult {
  headlineLabel: string;
  headlineValue: string;
  secondaryLabel: string;
  secondaryValue: string;
  compareLabel?: string;
  compareValue?: string;
  verdict: string;
  pools: CardCalcPool[];
}

export interface CardCalcSpec {
  slug: string;
  title: string;
  subtitle: string;
  toggleLabel?: string;
  toggleDefault?: boolean;
  fields: CardCalcField[];
  presets: CardCalcPreset[];
  compute: (values: Record<string, number>, toggled: boolean) => CardCalcResult;
}

const num = (v: Record<string, number>, k: string) => Math.max(0, Number(v[k]) || 0);
const money = (v: number) => `${v < 0 ? '−' : ''}${formatINR(Math.abs(Math.round(v)), 0)}`;
const pool = (label: string, earned: number, cap: number, customNote?: string): CardCalcPool => {
  const used = Math.min(earned, cap);
  const lost = earned - used;
  const full = cap > 0 && earned >= cap;
  return {
    label,
    used,
    cap,
    tone: full ? 'warning' : used > 0 ? 'success' : 'accent',
    note:
      customNote ??
      (lost > 0.5
        ? `Cap hit — ${money(lost)} extra is lost each cycle.`
        : earned > 0
          ? `${money(cap - used)} remaining before cap.`
          : 'Enter spend above to fill this cap.'),
  };
};

export const CARD_CALCULATORS: Record<string, CardCalcSpec> = {
  'hsbc-live-plus': {
    slug: 'hsbc-live-plus',
    title: 'Monthly cashback estimator',
    subtitle: '10% groceries/dining/delivery/shopping/utilities (₹1,200 cap) · 1.5% other',
    fields: [
      { key: 'accel', label: '10% categories / mo (₹)', defaultValue: 10000 },
      { key: 'other', label: 'Other domestic / mo (₹)', defaultValue: 5000 },
    ],
    presets: [
      { label: 'Light', values: { accel: 6000, other: 3000 } },
      { label: 'Max cap', values: { accel: 12000, other: 5000 } },
      { label: 'Heavy', values: { accel: 18000, other: 10000 } },
    ],
    compute: (v) => {
      const accel = num(v, 'accel');
      const other = num(v, 'other');
      const accelRaw = accel * 0.1;
      const accelKept = Math.min(accelRaw, 1200);
      const otherEarned = other * 0.015;
      const month = accelKept + otherEarned;
      const annualSpend = (accel + other) * 12;
      const waived = annualSpend > 200000;
      const netYear = month * 12 - (waived ? 0 : 1179);
      return {
        headlineLabel: 'Cashback / cycle',
        headlineValue: money(month),
        secondaryLabel: 'Net / year (after fee)',
        secondaryValue: money(netYear),
        verdict:
          accel > 12000
            ? `Spend above ₹12,000 in 10% categories earns ₹0 extra — shift ${money(accel - 12000)} to another card.`
            : waived
              ? `Annual spend ${money(annualSpend)} clears the ₹2,00,000 renewal-fee waiver.`
              : `${money(200000 - annualSpend)} more/year waives the renewal fee (₹1,179 incl. GST).`,
        pools: [pool('Shared 10% cap', accelRaw, 1200)],
      };
    },
  },
  'indusind-kiwi-credit-card': {
    slug: 'indusind-kiwi-credit-card',
    title: 'Free Kiwi vs Kiwi Neon',
    subtitle: 'Whole ₹100 rule · 1% of credit limit/mo regular cap · Neon ₹999 + GST',
    fields: [
      { key: 'qr', label: 'Scan & Pay QR / mo (₹)', defaultValue: 10000 },
      { key: 'online', label: 'Online spends / mo (₹)', defaultValue: 2000 },
      { key: 'limit', label: 'Credit limit (₹)', defaultValue: 100000 },
      { key: 'size', label: 'Avg payment size (₹)', defaultValue: 400 },
    ],
    presets: [
      { label: 'UPI starter', values: { qr: 5000, online: 1000, limit: 75000, size: 250 } },
      { label: '₹1L Neon', values: { qr: 10000, online: 2000, limit: 100000, size: 450 } },
      { label: '₹1.5L max', values: { qr: 13000, online: 3000, limit: 150000, size: 500 } },
    ],
    compute: (v) => {
      const qr = num(v, 'qr');
      const online = num(v, 'online');
      const limit = Math.max(1000, num(v, 'limit') || 100000);
      const size = Math.max(1, num(v, 'size') || 400);
      const earning = (total: number) => {
        if (total < 100 || size <= 0) return 0;
        const whole = Math.floor(total / size);
        const left = total - whole * size;
        return whole * Math.floor(size / 100) * 100 + Math.floor(left / 100) * 100;
      };
      const spend = qr + online;
      const counted = spend > limit ? limit / spend : 1;
      const cap = limit * 0.01;
      const qrE = earning(qr) * counted;
      const onE = earning(online) * counted;
      const freeMonth = Math.min(qrE * 0.015 + onE * 0.005, cap);
      const neonMonth = Math.min(qrE * 0.02 + onE * 0.005, cap);
      const freeYear = freeMonth * 12;
      const eligible = spend * 12 * counted;
      const perRupee = eligible > 0 ? (neonMonth * 12) / eligible : 0;
      const milestones: [number, number][] = [
        [150000, 0.05],
        [100000, 0.04],
        [50000, 0.03],
      ];
      const hit = milestones.find(([at]) => eligible >= at);
      const neonGross = hit ? hit[0] * hit[1] + perRupee * (eligible - hit[0]) : neonMonth * 12;
      const neonNet = neonGross - 1178.82;
      const gap = Math.round(neonNet) - Math.round(freeYear);
      const lounges = milestones.filter(([at]) => eligible >= at).length;
      return {
        headlineLabel: gap > 0 ? 'Get Neon · net/yr' : 'Stay free · net/yr',
        headlineValue: money(gap > 0 ? neonNet : freeYear),
        secondaryLabel: 'Free Kiwi / yr',
        secondaryValue: money(freeYear),
        compareLabel: 'Neon net (after ₹1,179)',
        compareValue: money(neonNet),
        verdict:
          gap > 0
            ? `Neon beats Free Kiwi by ${money(gap)}/year after its ₹1,179 fee (+${lounges} lounge ${lounges === 1 ? 'visit' : 'visits'}).`
            : `Free Kiwi wins by ${money(-gap)}/year — stay free until yearly spends pass ₹1 lakh.`,
        pools: [
          pool('Monthly regular cap (1% of limit)', qrE * 0.02 + onE * 0.005, cap),
          pool(
            'Neon ₹1.5L milestone (5% + 3 lounges)',
            eligible,
            150000,
            eligible >= 150000
              ? 'All 3 Neon milestones unlocked (5% + 3 lounge visits).'
              : `${money(150000 - eligible)} more eligible spend/yr for max 5% tier.`,
          ),
        ],
      };
    },
  },
  'swiggy-hdfc-ornge-blck-credit-card': {
    slug: 'swiggy-hdfc-ornge-blck-credit-card',
    title: 'Swiggy HDFC Ornge vs BLCK',
    subtitle: 'Exact Oct 2026 terms · Ornge ₹590 vs BLCK ₹1,180 incl. GST',
    fields: [
      { key: 'swiggy', label: 'Swiggy / mo (₹)', defaultValue: 8000 },
      { key: 'online', label: 'Select online / mo (₹)', defaultValue: 15000 },
      { key: 'other', label: 'Other spends / mo (₹)', defaultValue: 10000 },
    ],
    presets: [
      { label: 'Foodie', values: { swiggy: 6000, online: 10000, other: 5000 } },
      { label: 'Balanced', values: { swiggy: 10000, online: 20000, other: 12000 } },
      { label: 'Max BLCK', values: { swiggy: 15000, online: 30000, other: 20000 } },
    ],
    compute: (v) => {
      const swiggy = num(v, 'swiggy');
      const online = num(v, 'online');
      const other = num(v, 'other');
      const ornge5 = Math.min((swiggy + online) * 0.05, 1500);
      const blck10 = Math.min(swiggy * 0.1, 1500);
      const blck5 = Math.min(online * 0.05, 1500);
      const one = Math.min(other * 0.01, 1000);
      const year = (swiggy + online + other) * 12;
      const orngeY2 = (ornge5 + one) * 12 - (year >= 150000 ? 0 : 590);
      const blckY2 = (blck10 + blck5 + one) * 12 - (year >= 200000 ? 0 : 1180);
      const diff = blckY2 - orngeY2;
      return {
        headlineLabel: diff > 0 ? 'BLCK wins · / mo' : 'Ornge wins · / mo',
        headlineValue: money(diff > 0 ? blck10 + blck5 + one : ornge5 + one),
        secondaryLabel: 'Ornge Year 2 net',
        secondaryValue: money(orngeY2),
        compareLabel: 'BLCK Year 2 net',
        compareValue: money(blckY2),
        verdict:
          diff > 0
            ? `BLCK pays ${money(diff)} more/year after fees${year >= 200000 ? ' (renewal waived)' : ''}.`
            : `Ornge pays ${money(-diff)} more/year after fees.`,
        pools: [
          pool('Ornge shared 5% cap', (swiggy + online) * 0.05, 1500),
          pool('BLCK Swiggy 10% cap', swiggy * 0.1, 1500),
          pool('BLCK online 5% cap', online * 0.05, 1500),
        ],
      };
    },
  },
  'phonepe-hdfc-ultimo-uno-credit-card': {
    slug: 'phonepe-hdfc-ultimo-uno-credit-card',
    title: 'PhonePe HDFC Ultimo vs Uno',
    subtitle: '1 pt = ₹1 statement cashback · monthly caps per category',
    fields: [
      { key: 'phonepe', label: 'PhonePe bills / mo (₹)', defaultValue: 8000 },
      { key: 'online', label: '7 online brands / mo (₹)', defaultValue: 6000 },
      { key: 'upi', label: 'Scan & Pay / mo (₹)', defaultValue: 10000 },
    ],
    presets: [
      { label: 'Starter', values: { phonepe: 4000, online: 3000, upi: 5000 } },
      { label: 'Sweet spot', values: { phonepe: 10000, online: 10000, upi: 15000 } },
    ],
    compute: (v) => {
      const pp = num(v, 'phonepe');
      const on = num(v, 'online');
      const upi = num(v, 'upi');
      const ultM = Math.min(pp * 0.1, 1000) + Math.min(on * 0.05, 500) + Math.min(upi * 0.01, 500);
      const unoM = Math.min(pp * 0.02, 500) + Math.min(on * 0.01, 500) + Math.min(upi * 0.01, 500);
      const year = (pp + on + upi) * 12;
      const ultNet = ultM * 12 - (year >= 200000 ? 0 : 1179);
      const unoNet = unoM * 12 - (year >= 100000 ? 0 : 589);
      const diff = ultNet - unoNet;
      return {
        headlineLabel: diff > 0 ? 'Ultimo / mo' : 'Uno / mo',
        headlineValue: money(diff > 0 ? ultM : unoM),
        secondaryLabel: 'Ultimo net / yr',
        secondaryValue: money(ultNet),
        compareLabel: 'Uno net / yr',
        compareValue: money(unoNet),
        verdict:
          diff > 0
            ? `Ultimo earns ${money(diff)} more/year after fees${year >= 200000 ? ' (fee waived)' : ''}.`
            : `Uno saves ${money(-diff)}/year on these spends.`,
        pools: [
          pool('Ultimo PhonePe 10% cap', pp * 0.1, 1000),
          pool('Ultimo online 5% cap', on * 0.05, 500),
          pool('Scan & Pay 1% cap', upi * 0.01, 500),
        ],
      };
    },
  },
  'bobcard-cashback-credit-card': {
    slug: 'bobcard-cashback-credit-card',
    title: 'Cycle cashback estimator',
    subtitle: '5% online (₹1,500 extra-4% cap, needs ≥4 txns) · 1% base elsewhere',
    toggleLabel: 'At least 4 transactions this cycle',
    toggleDefault: true,
    fields: [
      { key: 'online', label: 'Domestic online (₹)', defaultValue: 20000 },
      { key: 'offline', label: 'Offline POS (₹)', defaultValue: 8000 },
      { key: 'intl', label: 'International (₹)', defaultValue: 0 },
    ],
    presets: [
      { label: '₹15k online', values: { online: 15000, offline: 5000, intl: 0 } },
      { label: 'Cap hit', values: { online: 37500, offline: 10000, intl: 0 } },
    ],
    compute: (v, fourTxns) => {
      const online = num(v, 'online');
      const offline = num(v, 'offline');
      const intl = num(v, 'intl');
      const base = (online + offline + intl) * 0.01;
      const extraRaw = fourTxns ? online * 0.04 : 0;
      const extra = Math.min(extraRaw, 1500);
      const forex = intl * 0.035 * 1.18;
      const net = base + extra - forex;
      return {
        headlineLabel: 'Net cashback / cycle',
        headlineValue: money(net),
        secondaryLabel: 'Annual plan net',
        secondaryValue: money(net * 12 - 588.82),
        compareLabel: 'Forex markup cost',
        compareValue: money(forex),
        verdict: !fourTxns
          ? 'Make ≥4 transactions in the cycle or you lose the extra 4% on online spends.'
          : online > 37500
            ? 'Online spend above ₹37,500 drops to 1% — move extra spend to another card.'
            : 'No spend-based fee waiver on this card (annual ₹589 incl. GST).',
        pools: [pool('Extra 4% online cap', extraRaw, 1500)],
      };
    },
  },
  'idfc-first-hello-cashback-credit-card': {
    slug: 'idfc-first-hello-cashback-credit-card',
    title: 'Hello Cashback estimator',
    subtitle: '3% ≤₹10k / 5% >₹10k online (₹1,000 cap) · ₹1,500 total cap/cycle',
    fields: [
      { key: 'online', label: 'Online spends (₹)', defaultValue: 18000 },
      { key: 'offline', label: 'Offline / UPI (₹)', defaultValue: 10000 },
      { key: 'utilities', label: 'Utilities (₹)', defaultValue: 4000 },
    ],
    presets: [
      { label: 'Everyday', values: { online: 12000, offline: 6000, utilities: 3000 } },
      { label: 'Max online', values: { online: 24000, offline: 10000, utilities: 5000 } },
    ],
    compute: (v) => {
      const online = num(v, 'online');
      const offline = num(v, 'offline');
      const utilities = num(v, 'utilities');
      const onlineRaw = Math.min(online, 10000) * 0.03 + Math.max(online - 10000, 0) * 0.05;
      const onlineKept = Math.min(onlineRaw, 1000);
      const allRaw = onlineKept + (offline + utilities) * 0.01;
      const total = Math.min(allRaw, 1500);
      const utilFee = utilities > 20000 ? utilities * 0.01 * 1.18 : 0;
      const net = total - utilFee;
      const yrSpend = (online + offline + utilities) * 12;
      const renewalFee = yrSpend >= 200000 ? 0 : yrSpend >= 100000 ? 590 : 1180;
      return {
        headlineLabel: 'Net cashback / cycle',
        headlineValue: money(net),
        secondaryLabel: 'Year 1 (after ₹1,180)',
        secondaryValue: money(net * 12 - 1180),
        compareLabel: 'Year 2 renewal fee',
        compareValue: money(renewalFee),
        verdict:
          utilFee > 0
            ? `Utility spend >₹20,000 triggers ${money(utilFee)} fee incl. GST.`
            : online < 10000
              ? `${money(10000 - online)} more online unlocks the 5% slab.`
              : `Renewal fee next year: ${money(renewalFee)} (${yrSpend >= 200000 ? 'waived' : 'waived at ₹2L/yr'}).`,
        pools: [
          pool('Online 3%/5% cap', onlineRaw, 1000),
          pool('Total cycle cashback cap', allRaw, 1500),
        ],
      };
    },
  },
};

export function getCardCalculator(slug: string): CardCalcSpec | null {
  return CARD_CALCULATORS[slug] ?? null;
}
