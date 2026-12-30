import assert from 'node:assert/strict';
import test from 'node:test';

import { calculateLoan, calculateNoCostEmi, noCostVerdict, prepaymentPlan } from './emi.ts';
import { computeTxCharge, resolveTxRule } from './tx-charges.ts';
import { evaluateMovieOffer, rankMovieEvaluations } from './movie-offers.ts';
import { buildSafeUpiId, buildUpiPaymentUri, extractUpiBankSpecs } from './upi.ts';
import { getCardCalculator } from './card-calcs.ts';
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

test('Per-card calculators: HSBC Live+, Kiwi, Swiggy HDFC, PhonePe HDFC, BoBCARD, IDFC FIRST Hello', () => {
  // HSBC Live+ 10% cap at ₹1,200 + 1.5% other + ₹2L waiver
  const hsbc = getCardCalculator('hsbc-live-plus')!;
  const hsbcCap = hsbc.compute({ accel: 15000, other: 5000 }, false);
  assert.equal(hsbcCap.headlineValue, '₹1,275');
  assert.equal(hsbcCap.pools[0]?.used, 1200);
  assert.ok(hsbcCap.verdict.includes('₹3,000'));

  // IndusInd Kiwi whole ₹100 rounding & Neon vs Free comparison
  const kiwi = getCardCalculator('indusind-kiwi-credit-card')!;
  const kiwiLight = kiwi.compute({ qr: 5000, online: 1000, limit: 75000, size: 250 }, false);
  assert.ok(kiwiLight.headlineLabel.includes('Stay free'));
  const kiwiHeavy = kiwi.compute({ qr: 13000, online: 3000, limit: 150000, size: 500 }, false);
  assert.ok(kiwiHeavy.headlineLabel.includes('Neon'));

  // Swiggy HDFC Ornge vs BLCK caps
  const swiggy = getCardCalculator('swiggy-hdfc-ornge-blck-credit-card')!;
  const swiggyBal = swiggy.compute({ swiggy: 10000, online: 20000, other: 12000 }, false);
  assert.equal(swiggyBal.pools[1]?.used, 1000); // BLCK 10% of 10k
  assert.equal(swiggyBal.pools[2]?.used, 1000); // BLCK 5% of 20k
  assert.ok(swiggyBal.verdict.includes('BLCK'));

  // PhonePe HDFC Ultimo vs Uno
  const pp = getCardCalculator('phonepe-hdfc-ultimo-uno-credit-card')!;
  const ppSweet = pp.compute({ phonepe: 10000, online: 10000, upi: 15000 }, false);
  assert.equal(ppSweet.headlineValue, '₹1,650'); // 1000 + 500 + 150

  // BoBCARD Cashback: ≥4 txn rule & forex cost with 18% GST
  const bob = getCardCalculator('bobcard-cashback-credit-card')!;
  const bobNo4 = bob.compute({ online: 20000, offline: 0, intl: 0 }, false);
  assert.equal(bobNo4.headlineValue, '₹200'); // 1% base only when <4 txns
  const bob4 = bob.compute({ online: 40000, offline: 0, intl: 0 }, true);
  assert.equal(bob4.headlineValue, '₹1,900'); // 1% of 40k (400) + capped 1500
  const bobFx = bob.compute({ online: 0, offline: 0, intl: 10000 }, true);
  assert.equal(bobFx.compareValue, '₹413'); // 10000 * 3.5% * 1.18

  // IDFC FIRST Hello Cashback: 3%/5% slab, ₹1,000 online cap, utility fee >₹20k
  const idfc = getCardCalculator('idfc-first-hello-cashback-credit-card')!;
  const idfcLow = idfc.compute({ online: 8000, offline: 0, utilities: 0 }, false);
  assert.equal(idfcLow.headlineValue, '₹240');
  const idfcHigh = idfc.compute({ online: 24000, offline: 10000, utilities: 25000 }, false);
  assert.ok(idfcHigh.verdict.includes('Utility spend >₹20,000'));
});
