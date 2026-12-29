#!/usr/bin/env node
/**
 * Cross-repo parity verifier: compares avhishek.in's original JS calculation
 * engines directly against the mobile app's pure TypeScript modules.
 *
 * Usage:
 *   AVHISHEK_SITE_DIR=/path/to/abhishek-credit-cards node scripts/verify-parity.mjs
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

import {
  calculateLoan,
  calculateNoCostEmi,
  prepaymentPlan,
} from '../src/features/calculators/core/emi.ts';
import { computeTxCharge, resolveTxRule } from '../src/features/calculators/core/tx-charges.ts';
import { evaluateMovieOffer } from '../src/features/calculators/core/movie-offers.ts';

const require = createRequire(import.meta.url);
const siteIdx = process.argv.indexOf('--source');
const SITE_DIR = (siteIdx >= 0 && process.argv[siteIdx + 1]) || process.env.AVHISHEK_SITE_DIR;

if (!SITE_DIR || !fs.existsSync(SITE_DIR)) {
  console.error('Pass --source /path/to/abhishek-credit-cards or set AVHISHEK_SITE_DIR');
  process.exit(1);
}

const EmiCore = require(path.join(SITE_DIR, 'assets/emi-core.js'));
const TxCore = require(path.join(SITE_DIR, 'assets/tx-charges-core.js'));
const MovieCore = require(path.join(SITE_DIR, 'assets/movie-offers-core.js'));

let checks = 0;

// 1. Loan EMI parity vectors
const loanVectors = [
  {
    principal: 1000000,
    annualRate: 10.5,
    totalMonths: 60,
    fee: { type: 'percent', value: 1 },
    feeGst: true,
  },
  {
    principal: 500000,
    annualRate: 0,
    totalMonths: 24,
    fee: { type: 'fixed', value: 1500 },
    feeGst: true,
  },
  {
    principal: 250000,
    annualRate: 14.99,
    totalMonths: 36,
    method: 'flat',
    fee: { type: 'none' },
    feeGst: false,
  },
  {
    principal: 12000000,
    annualRate: 8.75,
    totalMonths: 240,
    fee: { type: 'percent', value: 0.5, max: 10000 },
    feeGst: true,
  },
  { principal: 10000, annualRate: 18, totalMonths: 1, fee: { type: 'none' }, feeGst: false },
];

for (const v of loanVectors) {
  const web = EmiCore.loan(v);
  const app = calculateLoan(v);
  assert.equal(app.ok, web.ok);
  assert.equal(app.emi, web.emi, `EMI mismatch for ${JSON.stringify(v)}`);
  assert.equal(app.totalInterest, web.totalInterest);
  assert.equal(app.fee, web.fee);
  assert.equal(app.feeGst, web.feeGst);
  assert.equal(app.totalRepayment, web.totalRepayment);
  assert.equal(app.finalBalance, web.finalBalance);
  assert.equal(Number(app.apr.toFixed(6)), Number(web.apr.toFixed(6)));
  checks += 1;
}

// 2. Prepayment parity
const pWeb = EmiCore.prepaymentPlan({
  principal: 1000000,
  annualRate: 10.5,
  months: 60,
  prepayments: [{ month: 12, amount: 100000 }],
  recurring: { amount: 3000, fromMonth: 1 },
  strategy: 'tenure',
});
const pApp = prepaymentPlan({
  principal: 1000000,
  annualRate: 10.5,
  months: 60,
  prepayments: [{ month: 12, amount: 100000 }],
  recurring: { amount: 3000, fromMonth: 1 },
  strategy: 'tenure',
});
assert.equal(pApp.interestSaved, pWeb.interestSaved);
assert.equal(pApp.monthsSaved, pWeb.monthsSaved);
assert.equal(pApp.newMonths, pWeb.newMonths);
checks += 1;

// 3. No-Cost EMI parity across all modes
for (const mode of ['regular', 'upfront', 'cashback', 'lowcost', 'custom']) {
  const inp = {
    price: 59999,
    months: 9,
    annualRate: 15.99,
    mode,
    subsidyPct: 50,
    customUpfront: 2000,
    customCashback: 1000,
    fee: { type: 'fixed', value: 299 },
    feeGst: true,
    gstOnInterest: true,
    roundEmi: 'rupee',
    bankDiscountFull: 1500,
  };
  const web = EmiCore.noCost(inp);
  const app = calculateNoCostEmi(inp);
  assert.equal(app.ok, web.ok);
  assert.equal(app.emi, web.emi, `NoCost mode=${mode}`);
  assert.equal(app.interest, web.interest);
  assert.equal(app.interestGst, web.interestGst);
  assert.equal(app.fee, web.fee);
  assert.equal(app.feeGst, web.feeGst);
  assert.equal(app.effectiveCost, web.effectiveCost);
  assert.equal(app.difference, web.difference);
  checks += 1;
}

// 4. Transaction charges parity against ALL 14 banks in generated dataset
const txData = JSON.parse(fs.readFileSync('src/data/generated/tx-charges.json', 'utf8'));
for (const issuerId of Object.keys(txData.issuers)) {
  for (const cat of ['wallet', 'utility']) {
    const rw = TxCore.resolve(txData.rules, issuerId, null, cat, '2026-12-29');
    const ra = resolveTxRule(txData.rules, issuerId, null, cat, '2026-12-29');
    for (const amount of [5000, 10000, 15000, 50000]) {
      const cw = TxCore.compute(rw.rule, { amount, prior: 0, today: '2026-12-29' });
      const ca = computeTxCharge(ra.rule, { amount, prior: 0, today: '2026-12-29' });
      assert.equal(ca.kind, cw.kind, `tx kind mismatch ${issuerId}/${cat}/${amount}`);
      assert.equal(ca.fee, cw.fee, `tx fee mismatch ${issuerId}/${cat}/${amount}`);
      assert.equal(ca.gst, cw.gst, `tx gst mismatch ${issuerId}/${cat}/${amount}`);
      assert.equal(ca.total, cw.total, `tx total mismatch ${issuerId}/${cat}/${amount}`);
      checks += 1;
    }
  }
}

// 5. Movie offers parity across ALL 229 real offers!
const movieData = JSON.parse(fs.readFileSync('src/data/generated/movie-offers.json', 'utf8'));
for (const offer of movieData.offers) {
  for (const booking of [
    { price: 250, tickets: 2, date: '2026-12-29', today: '2026-12-29' },
    { price: 500, tickets: 4, date: '2027-01-02', today: '2026-12-29' },
  ]) {
    const mw = MovieCore.evaluate(offer, booking);
    const ma = evaluateMovieOffer(offer, booking);
    if (mw === null) {
      assert.equal(ma, null, `movie null mismatch ${offer.id}`);
    } else {
      assert.ok(ma !== null, `movie expected non-null ${offer.id}`);
      assert.equal(ma.eligible, mw.eligible, `movie eligible ${offer.id}`);
      assert.equal(ma.discount, mw.discount, `movie discount ${offer.id}`);
      assert.equal(ma.payable, mw.payable, `movie payable ${offer.id}`);
    }
    checks += 1;
  }
}

console.log(`PARITY VERIFIED: ${checks}/${checks} exact matches vs avhishek.in source engines!`);
