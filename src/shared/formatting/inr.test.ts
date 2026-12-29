import assert from 'node:assert/strict';
import test from 'node:test';

import {
  formatCompactINR,
  formatINR,
  formatPct,
  groupIndianDigits,
  parseAmountIN,
  round2,
} from './inr.ts';

test('groupIndianDigits formats Indian lakh and crore groups', () => {
  assert.equal(groupIndianDigits('999'), '999');
  assert.equal(groupIndianDigits('1000'), '1,000');
  assert.equal(groupIndianDigits('100000'), '1,00,000');
  assert.equal(groupIndianDigits('12345678'), '1,23,45,678');
});

test('formatINR handles decimals, negatives, zero, and non-finite inputs', () => {
  assert.equal(formatINR(1000000), '₹10,00,000');
  assert.equal(formatINR(21493.895, 2), '₹21,493.90');
  assert.equal(formatINR(-0, 0), '₹0');
  assert.equal(formatINR(-1250), '−₹1,250');
  assert.equal(formatINR(Number.NaN), '—');
  assert.equal(formatINR(Number.POSITIVE_INFINITY), '—');
});

test('round2 guards floating point traps and negative zero', () => {
  assert.equal(round2(1.005), 1.01);
  assert.equal(round2(0.1 + 0.2), 0.3);
  assert.equal(Object.is(round2(-0), -0), false);
});

test('parseAmountIN supports Indian shorthand and rejects malformed inputs', () => {
  assert.equal(parseAmountIN('₹1,25,000'), 125000);
  assert.equal(parseAmountIN('Rs. 2,500.50'), 2500.5);
  assert.equal(parseAmountIN('1.5L'), 150000);
  assert.equal(parseAmountIN('2 lakh'), 200000);
  assert.equal(parseAmountIN('1cr'), 10000000);
  assert.equal(parseAmountIN('50k'), 50000);
  assert.ok(Number.isNaN(parseAmountIN('')));
  assert.ok(Number.isNaN(parseAmountIN('12.34.56')));
});

test('formatCompactINR and formatPct', () => {
  assert.equal(formatCompactINR(1500000), '₹15 L');
  assert.equal(formatCompactINR(25000000), '₹2.5 Cr');
  assert.equal(formatPct(10.5), '10.50%');
});
