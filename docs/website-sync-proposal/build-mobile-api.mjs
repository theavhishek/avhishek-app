#!/usr/bin/env node
/**
 * PROPOSAL ONLY — Do NOT run against production automatically.
 *
 * Optional build-time script the owner can drop into
 * `theavhishek/abhishek-credit-cards` (`scripts/mobile/build-api.mjs`) so every
 * Vercel deploy emits static, zero-cost, versioned JSON endpoints under
 * `api/mobile/v1/` (or `public/api/mobile/v1/`), enabling 100% live sync of
 * cards, movie offers, daily deals, bank support, bill-pay, and EMI rules to
 * the Avhishek mobile app with zero backend server cost.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = process.cwd();
const OUT = path.join(ROOT, 'mobile-api', 'v1');
fs.mkdirSync(OUT, { recursive: true });

function loadGlobal(relPath) {
  const ctx = { window: {}, self: {}, module: { exports: {} }, exports: {} };
  ctx.self = ctx.window;
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, relPath), 'utf8'), ctx, { timeout: 5000 });
  return Object.keys(ctx.window).length ? ctx.window : ctx.module.exports;
}

const files = {};
function emit(name, payload) {
  const json = JSON.stringify({ schemaVersion: 1, generatedAt: new Date().toISOString(), data: payload }) + '\n';
  fs.writeFileSync(path.join(OUT, name), json, 'utf8');
  files[name] = crypto.createHash('sha256').update(json).digest('hex').slice(0, 16);
}

emit('portfolio.json', loadGlobal('assets/data.js').PORTFOLIO_DATA);
emit('support.json', loadGlobal('assets/support-data.js').SUPPORT_CONTACTS);
const pay = loadGlobal('assets/pay-data.js');
emit('pay-methods.json', {
  checked: pay.PAY_CHECKED || '',
  bbpsChecked: pay.PAY_BBPS_CHECKED || '',
  bbpsOthers: pay.PAY_BBPS_OTHERS || [],
  methods: pay.PAY_METHODS || {},
});
emit('movie-offers.json', loadGlobal('assets/movie-offers-data.js').MOVIE_OFFERS);
emit('deals.json', loadGlobal('assets/deals-data.js').DAILY_DEALS);
emit('emi-issuers.json', loadGlobal('assets/emi-issuers.js').EMI_ISSUERS);
emit('tx-charges.json', loadGlobal('assets/tx-charges-data.js').TX_CHARGES);
emit(
  'updates-index.json',
  JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/updates-index.json'), 'utf8')),
);

emit('manifest.json', { minSupportedAppVersion: '1.0.0', files });
console.log('Emitted static mobile API proposal in', OUT, Object.keys(files));
