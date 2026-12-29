---
name: financial-calculator-validation
description: >-
  Validates mathematical accuracy, paise-level rounding, GST, processing fees,
  Indian currency formatting, boundary inputs, and parity with avhishek.in's
  verified formulas (Loan EMI, No-Cost EMI, card reward caps, transaction
  charges). Use whenever creating, porting, modifying, or testing any financial
  calculator or fee logic.
---

# Financial Calculator Validation

Financial errors destroy user trust immediately. Every calculator in the
Avhishek app (Loan EMI, No-Cost EMI, credit card reward/cap calculators,
wallet/utility fee calculators) must pass strict numerical, rounding, GST, and
edge-case verification before shipping.

## Activation Criteria

Activate this skill when you:
- Implement or modify Loan EMI, No-Cost EMI, prepayment savings, effective APR,
  reward rate, milestone, cap, forex markup, or transaction-charge logic.
- Port or cross-check formulas against `avhishek.in`'s `assets/emi-core.js` and
  `scripts/emi/emi.test.mjs`.
- Format or parse INR values (`₹`, lakh/crore grouping, `1.5L`, `2cr`).

## Reference Rules from `avhishek.in` (`assets/emi-core.js`)

Verified directly from the website source (keep parity unless intentionally
corrected with documented justification):
- **Paise rounding**: Round monetary postings to 2 decimals using half-away-from-zero
  with `Number.EPSILON` guard against `1.005`-style floating-point drift:
  ```ts
  export function round2(n: number): number {
    const sign = n < 0 ? -1 : 1;
    return (sign * Math.round((Math.abs(n) + Number.EPSILON) * 100)) / 100;
  }
  ```
- **Reducing-balance EMI**:
  - When `r > 0`: `EMI = P * r * (1 + r)^n / ((1 + r)^n - 1)`, where
    `r = annualRatePercent / 12 / 100`.
  - When `r === 0`: fallback cleanly to `P / n` (never divide by zero / `NaN`).
- **Tenure bound**: Clamp/validate tenure (`1 <= n <= 600` months for loans —
  anything >50 years is rejected as invalid input).
- **Zero closing balance**: Final installment MUST absorb cumulative rounding
  residual so the closing balance after month `n` equals **exact `0.00`**.
- **Card EMIs**: Whole-rupee rounding where issuer examples publish whole rupees
  (e.g., SBI Card / Amex conventions), adjusting the final installment.
- **No-Cost EMI GST & fees**: Always model Indian **18% GST on interest
  component** AND **18% GST on processing fee** separately (never charge GST on
  principal repayment; never silently omit GST). Reflect effective annualized
  cost (XIRR / IRR solved cleanly with convergence bounds) vs sticker "0%".
- **Indian shorthand parsing**: Safely parse `"₹1,25,000"`, `"Rs. 2,500.50"`,
  `"1.5L"`, `"2 lakh"`, `"1cr"`, rejecting negatives, `NaN`, `Infinity`, empty
  strings, and malformed multi-decimal inputs.

## Mandatory Edge-Case Test Matrix

Every calculator module MUST have automated unit tests covering:
1. **Standard reference vectors**: Exact match against `avhishek.in`
   `scripts/emi/emi.test.mjs` and bank-published illustration tables (within
   declared paise/rupee tolerance).
2. **0% interest rate**: No `NaN`, exact `P / n`, exact `0` closing balance.
3. **1-month tenure** (`n = 1`): Single installment equals `P + interest`, zero
   closing balance.
4. **High tenure boundary** (`n = 360`, `n = 600`) and invalid (`n = 0`, `-5`,
   `601`, `12.5`).
5. **Very small & very large principals**: `₹1`, `₹100`, `₹10,00,000`,
   `₹10,00,00,000` (10 crore) — check overflow and precision drift.
6. **Floating-point traps**: Values known to expose IEEE-754 drift (e.g.,
   `1.005`, `0.1 + 0.2`, `19.99 * 100`).
7. **GST accuracy**: Verify 18% GST applies to interest + processing fee only,
   matching paise rounding at every posted line item.
8. **Prepayment invariants**: Prepayment never *increases* total interest or
   extends tenure; full payoff stops schedule cleanly without negative balance.
9. **Cap & milestone logic (credit cards)**: Shared caps vs per-category caps,
   monthly vs billing-cycle vs calendar-month resets, exclusions (rent, fuel,
   wallet, govt, utilities), base rate vs accelerated delta caps (e.g., BOBCARD
   5% where cap applies only to the extra 4%).
10. **Invariants**:
    - `sum(schedule.principal) === principal` (exact to `0.00`).
    - `finalRow.closingBalance === 0`.
    - `totalOutflow === principal + totalInterest + totalFees + totalGst`.
    - Output contains zero `NaN`, `Infinity`, or `-0` (`Object.is(x, -0)`).

## Practical Example: Invariant Assertion

```ts
expect(Object.is(result.closingBalance, -0)).toBe(false);
expect(result.schedule.at(-1)?.closingBalance).toBe(0);
expect(round2(sumPrincipal)).toBe(round2(input.principalInr));
expect(Number.isFinite(result.effectiveAprPercent)).toBe(true);
```

## Verification Checks

1. Run calculator unit tests (Node/Jest) and confirm 100% pass rate with zero
   skipped edge cases.
2. Verify cross-parity with `avhishek.in` reference vectors for at least 5
   Loan EMI and 5 No-Cost EMI scenarios (including 0% interest and GST).
3. Verify Indian digit grouping (`en-IN`: `₹10,00,000`, `₹1,23,456.78`) displays
   correctly on Android Hermes (watch out for missing `Intl` locale data —
   verify `Intl.NumberFormat('en-IN')` on Hermes or use a pure deterministic
   formatter!).
4. Verify inputs clearly distinguish disclaimer ("Illustrative estimate — not
   financial advice; verify with your bank's KFS/statement").
