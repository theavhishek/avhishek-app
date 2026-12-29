/**
 * Privacy-first credit card bill payment UPI ID builder.
 *
 * Security rule (non-negotiable):
 * - Banks requiring ONLY registered mobile + last 4/6 card digits are built
 *   in-memory on device (never stored, logged, or transmitted).
 * - Banks whose published format requires a full 15/16-digit card number (PAN)
 *   are marked `requiresFullPan: true` and expose ONLY a safe read-only format
 *   template + official bank bill-pay link — ZERO PAN input fields!
 */

export type PatternPart = string | { ph: string };

export interface PayMethod {
  kind: string;
  title: string;
  how?: string;
  fields?: {
    label: string;
    value?: string;
    pattern?: PatternPart[];
    example?: string;
    keys?: [string, string][];
  }[];
  verify?: boolean;
  time?: string;
  speed?: string;
  note?: string;
  src?: { label: string; url: string };
}

export interface PayBankEntry {
  checked?: string;
  methods?: PayMethod[];
}

export interface UpiBankSpec {
  bank: string;
  pattern: PatternPart[];
  templateText: string;
  requiresFullPan: boolean;
  mobileRequired: boolean;
  cardTailLength: number | null;
  example?: string;
  keys: [string, string][];
  time?: string;
  note?: string;
  source?: { label: string; url: string };
}

const UPI_BANK_ORDER = [
  'ICICI Bank',
  'Axis Bank',
  'Equitas Small Finance Bank',
  'AU Small Finance Bank',
  'SBI Card',
  'IDFC FIRST Bank',
  'American Express',
];

export function extractUpiBankSpecs(methodsByBank: Record<string, PayBankEntry>): UpiBankSpec[] {
  const ordered = UPI_BANK_ORDER.filter((b) => methodsByBank[b]);
  const specs: UpiBankSpec[] = [];
  for (const bank of ordered) {
    const entry = methodsByBank[bank];
    const method = (entry?.methods || []).find(
      (m) => m.kind === 'upi' && m.fields?.[0]?.pattern?.length,
    );
    const field = method?.fields?.[0];
    if (!method || !field?.pattern) continue;

    let requiresFullPan = false;
    let mobileRequired = false;
    let cardTailLength: number | null = null;
    const templateText = field.pattern
      .map((part) => {
        if (typeof part === 'string') return part;
        if (/mobile/i.test(part.ph)) {
          mobileRequired = true;
          return '<10-digit mobile>';
        }
        const last = part.ph.match(/last (\d+)/i);
        if (last?.[1]) {
          cardTailLength = Number(last[1]);
          return `<last ${last[1]} digits>`;
        }
        if (/(\d+)-digit/.test(part.ph)) {
          requiresFullPan = true;
          return `<${part.ph}>`;
        }
        return `<${part.ph}>`;
      })
      .join('');

    specs.push({
      bank,
      pattern: field.pattern,
      templateText,
      requiresFullPan,
      mobileRequired,
      cardTailLength,
      example: field.example,
      keys: field.keys || [],
      time: method.time,
      note: method.note,
      source: method.src,
    });
  }
  return specs;
}

export function buildSafeUpiId(
  spec: UpiBankSpec,
  input: { mobile: string; lastDigits: string },
): { ok: true; vpa: string } | { ok: false; error: string } {
  if (spec.requiresFullPan) {
    return {
      ok: false,
      error:
        'For your security, this app does not ask for full 15/16-digit card numbers. Copy the format guide below or use NEFT/IMPS.',
    };
  }
  const mobile = input.mobile.replace(/\D/g, '');
  const tail = input.lastDigits.replace(/\D/g, '');
  if (spec.mobileRequired && !/^[6-9]\d{9}$/.test(mobile)) {
    return { ok: false, error: 'Enter a valid 10-digit Indian mobile number.' };
  }
  if (spec.cardTailLength !== null && tail.length !== spec.cardTailLength) {
    return {
      ok: false,
      error: `Enter exactly the last ${spec.cardTailLength} digits of your card.`,
    };
  }
  const vpa = spec.pattern
    .map((part) => {
      if (typeof part === 'string') return part;
      if (/mobile/i.test(part.ph)) return mobile;
      if (/last \d+/i.test(part.ph)) return tail;
      return '';
    })
    .join('');
  return { ok: true, vpa };
}

export function buildUpiPaymentUri(vpa: string, bankName: string, amount?: number): string {
  const params = new URLSearchParams({
    pa: vpa,
    pn: `${bankName} Credit Card Bill`,
    cu: 'INR',
  });
  if (amount !== undefined && Number.isFinite(amount) && amount > 0) {
    params.set('am', amount.toFixed(2));
  }
  return `upi://pay?${params.toString()}`;
}
