import assert from 'node:assert/strict';
import test from 'node:test';

import { calculateLoan, calculateNoCostEmi, noCostVerdict, prepaymentPlan } from './emi.ts';
import { computeTxCharge, resolveTxRule } from './tx-charges.ts';
import { evaluateMovieOffer, rankMovieEvaluations } from './movie-offers.ts';
import { buildSafeUpiId, buildUpiPaymentUri, extractUpiBankSpecs } from './upi.ts';
import { dealFigure, dropStatus, isBestDeal } from './deals.ts';

test('Loan EMI invariant checks: ₹10L @ 10.5% for 5 years', () => {
  const res = calculateLoan({
    principal: 1000000,
    annualRate: 10.5,
    totalMonths: 60,
    fee: { type: 'percent', value: 1 },
    feeGst: true,
    gstRate: 18,
  });
  assert.equal(res.ok, true);
  if (!res.ok) return;
  assert.equal(res.emi, 21493.9);
  assert.equal(res.finalBalance, 0);
  assert.equal(res.fee, 10000);
  assert.equal(res.feeGst, 1800);
  assert.equal(res.schedule.rows.at(-1)?.closing, 0);
  assert.equal(Object.is(res.finalBalance, -0), false);
});

test('Loan EMI 0% interest and boundary tenures', () => {
  const zero = calculateLoan({ principal: 120000, annualRate: 0, totalMonths: 12 });
  assert.equal(zero.ok, true);
  if (!zero.ok) return;
  assert.equal(zero.emi, 10000);
  assert.equal(zero.totalInterest, 0);
  assert.equal(zero.finalBalance, 0);

  const oneMo = calculateLoan({ principal: 50000, annualRate: 12, totalMonths: 1 });
  assert.equal(oneMo.ok, true);
  if (!oneMo.ok) return;
  assert.equal(oneMo.emi, 50500);
  assert.equal(oneMo.finalBalance, 0);

  const bad = calculateLoan({ principal: 100000, annualRate: 10, totalMonths: 601 });
  assert.equal(bad.ok, false);
});

test('Prepayment strictly saves interest and reduces tenure', () => {
  const plan = prepaymentPlan({
    principal: 1000000,
    annualRate: 10.5,
    months: 60,
    recurring: { amount: 5000, fromMonth: 1 },
    strategy: 'tenure',
  });
  assert.ok(plan.interestSaved > 0);
  assert.ok(plan.monthsSaved > 0);
  assert.equal(plan.adjusted.finalBalance, 0);
});

test('No-Cost EMI charges 18% GST on interest and fee (never zero)', () => {
  const res = calculateNoCostEmi({
    price: 50000,
    months: 6,
    annualRate: 16,
    mode: 'upfront',
    fee: { type: 'fixed', value: 299 },
    feeGst: true,
    gstOnInterest: true,
    gstRate: 18,
    interestGstRate: 18,
    roundEmi: 'rupee',
  });
  assert.equal(res.ok, true);
  if (!res.ok) return;
  assert.ok(res.interest > 0);
  assert.ok(res.interestGst > 0);
  assert.equal(res.fee, 299);
  assert.equal(res.feeGst, 53.82);
  assert.ok(res.effectiveCost > res.fullNet);
  assert.equal(noCostVerdict(res).kind, 'extra');
});

test('Transaction charges: threshold, excess, GST, and explicit_no_fee', () => {
  const rules = {
    a: {
      issuer: 'hdfc',
      category: 'wallet',
      status: 'confirmed',
      calculator_enabled: true,
      trigger_operator: 'gt',
      threshold_inr: 10000,
      period: 'calendar_month',
      fee_basis: 'full_aggregate',
      rate_pct: 1,
      gst_pct: 18,
    },
    b: {
      issuer: 'amex',
      category: 'wallet',
      status: 'no_separate_fee_listed',
      calculator_enabled: false,
    },
    c: {
      issuer: 'test',
      category: 'utility',
      status: 'explicit_no_fee',
    },
  };
  const hdfc = resolveTxRule(rules, 'hdfc', null, 'wallet', '2026-12-29');
  assert.equal(
    computeTxCharge(hdfc.rule, { amount: 10000, prior: 0, today: '2026-12-29' }).kind,
    'free',
  );
  const over = computeTxCharge(hdfc.rule, { amount: 15000, prior: 0, today: '2026-12-29' });
  assert.equal(over.fee, 150);
  assert.equal(over.gst, 27);
  assert.equal(over.total, 177);

  // Missing/not-listed must NEVER report zero!
  const amex = computeTxCharge(rules.b, { amount: 5000, today: '2026-12-29' });
  assert.equal(amex.total, null);
  assert.equal(amex.kind, 'not_listed');

  assert.equal(computeTxCharge(rules.c, { amount: 5000, today: '2026-12-29' }).kind, 'exempt');
});

test('Movie offers: BOGO, min tickets, caps, ranking', () => {
  const bogo = {
    id: 'bogo-1',
    platform: 'bms',
    issuer: 'icici',
    cards: ['Sapphiro'],
    cardType: 'credit',
    kind: 'bogo',
    category: ['movies'],
    benefit: 'BOGO up to ₹500',
    capTicket: 500,
    freeTickets: 1,
    status: 'verified',
  };
  const one = evaluateMovieOffer(bogo, { price: 300, tickets: 1, today: '2026-12-29' });
  assert.equal(one?.eligible, false);
  const two = evaluateMovieOffer(bogo, { price: 300, tickets: 2, today: '2026-12-29' });
  assert.equal(two?.eligible, true);
  assert.equal(two?.discount, 300);
  assert.equal(two?.payable, 300);
  const expensive = evaluateMovieOffer(bogo, { price: 800, tickets: 2, today: '2026-12-29' });
  assert.equal(expensive?.discount, 500);
  assert.equal(rankMovieEvaluations([one!, two!])[0]?.eligible, true);
});

test('UPI builder generates safe mobile+last4 VPAs and blocks full PAN', () => {
  const specs = extractUpiBankSpecs({
    'ICICI Bank': {
      methods: [
        {
          kind: 'upi',
          title: 'UPI',
          fields: [
            {
              label: 'UPI ID',
              pattern: [
                'ccpay.',
                { ph: 'registered mobile number' },
                { ph: 'last 4 card digits' },
                '@icici',
              ],
            },
          ],
        },
      ],
    },
    'SBI Card': {
      methods: [
        {
          kind: 'upi',
          title: 'UPI',
          fields: [
            { label: 'UPI ID', pattern: ['Sbicard.', { ph: '16-digit card number' }, '@SBI'] },
          ],
        },
      ],
    },
  });
  const icici = specs.find((s) => s.bank === 'ICICI Bank')!;
  const sbi = specs.find((s) => s.bank === 'SBI Card')!;
  assert.equal(icici.requiresFullPan, false);
  assert.equal(sbi.requiresFullPan, true);

  const built = buildSafeUpiId(icici, { mobile: '9876543210', lastDigits: '1234' });
  assert.equal(built.ok, true);
  if (built.ok) {
    assert.equal(built.vpa, 'ccpay.98765432101234@icici');
    assert.ok(buildUpiPaymentUri(built.vpa, 'ICICI Bank', 500).startsWith('upi://pay?'));
  }

  const blocked = buildSafeUpiId(sbi, { mobile: '9876543210', lastDigits: '1234' });
  assert.equal(blocked.ok, false);
});

test('Deals core: figure, best deal threshold, and IST window status', () => {
  const drop = {
    source: 'cred',
    date: '2026-12-29',
    deals: [{ brand: 'Amazon Shopping Voucher', discount: 3 }],
  };
  assert.deepEqual(dealFigure(drop.deals[0]!, drop), { big: '3%', small: 'off' });
  assert.equal(isBestDeal(drop.deals[0]!, drop), true);
  const midDayIst = Date.UTC(2026, 11, 29, 6, 30); // 12:00 IST
  assert.equal(dropStatus(drop, midDayIst), 'live');
});
