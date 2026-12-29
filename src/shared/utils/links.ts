/**
 * Safe external URL & deep-link validators.
 * Rejects javascript:, file:, intent:, and malformed URIs.
 */

const ALLOWED_WEB_SCHEMES = new Set(['https:']);
const ALLOWED_ACTION_SCHEMES = new Set(['https:', 'tel:', 'mailto:', 'upi:']);

export function isSafeWebUrl(raw: string | undefined | null): raw is string {
  if (!raw || typeof raw !== 'string') return false;
  try {
    const parsed = new URL(raw.trim());
    return ALLOWED_WEB_SCHEMES.has(parsed.protocol);
  } catch {
    return false;
  }
}

export function isSafeActionUrl(raw: string | undefined | null): raw is string {
  if (!raw || typeof raw !== 'string') return false;
  try {
    const parsed = new URL(raw.trim());
    return ALLOWED_ACTION_SCHEMES.has(parsed.protocol);
  } catch {
    return false;
  }
}

export function isSafeSlug(raw: string | undefined | null): raw is string {
  if (!raw || typeof raw !== 'string') return false;
  return /^[a-z0-9][a-z0-9-]{0,120}$/.test(raw);
}

export function cleanTelUri(phone: string): string {
  const cleaned = phone.replace(/[^+\d]/g, '');
  return `tel:${cleaned}`;
}

export function cleanMailtoUri(email: string, subject?: string): string {
  const cleanEmail = email.trim();
  if (subject) {
    return `mailto:${cleanEmail}?subject=${encodeURIComponent(subject)}`;
  }
  return `mailto:${cleanEmail}`;
}

export function bankLogoKeyFromName(bankName: string): string | null {
  const k = bankName.toLowerCase().trim();
  const map: Record<string, string> = {
    'axis bank': 'utib',
    axis: 'utib',
    'kotak mahindra bank': 'kkbk',
    kotak: 'kkbk',
    'sbi card': 'sbin',
    sbi: 'sbin',
    'idfc first bank': 'idfb',
    'idfc first': 'idfb',
    idfc: 'idfb',
    'icici bank': 'icic',
    icici: 'icic',
    bobcard: 'barb',
    'bank of baroda': 'barb',
    bob: 'barb',
    'yes bank': 'yesb',
    yesb: 'yesb',
    'hdfc bank': 'hdfc',
    hdfc: 'hdfc',
    'punjab national bank': 'punb',
    pnb: 'punb',
    'indian bank': 'idib',
    'bank of india': 'bkid',
    boi: 'bkid',
    'canara bank': 'cnrb',
    canara: 'cnrb',
    'rbl bank': 'ratn',
    rbl: 'ratn',
    'indusind bank': 'indb',
    indusind: 'indb',
    'au small finance bank': 'aubl',
    'au bank': 'aubl',
    au: 'aubl',
    'hsbc india': 'hsbc',
    hsbc: 'hsbc',
    'american express': 'americanexpress',
    amex: 'americanexpress',
    'csb bank': 'csbk',
    csb: 'csbk',
    'federal bank': 'fdrl',
    federal: 'fdrl',
    'standard chartered bank': 'scbl',
    'standard chartered': 'scbl',
    scbl: 'scbl',
    'union bank of india': 'ubin',
    'union bank': 'ubin',
    'dbs bank': 'dbs',
    dbs: 'dbs',
    onecard: 'onecard',
    'equitas small finance bank': 'esfb',
    equitas: 'esfb',
    'sbm bank india': 'sbm',
    sbm: 'sbm',
    'unity small finance bank': 'unity-custom',
    unity: 'unity-custom',
    'idbi bank': 'ibkl',
    idbi: 'ibkl',
    slice: 'slice',
    jupiter: 'jupiter',
    kiwi: 'kiwi',
    cred: 'cred',
  };
  if (map[k]) return map[k];
  for (const [prefix, code] of Object.entries(map)) {
    if (k.includes(prefix)) return code;
  }
  return null;
}

export function bankLogoKeyFromUrl(url: string | undefined | null): string | null {
  if (!url) return null;
  const m = url.match(/\/bank-logos\/([a-z0-9._-]+)\.(svg|png|webp)/i);
  return m?.[1] ?? null;
}

export function mapWebsitePathToAppRoute(urlOrPath: string): string | null {
  const path =
    urlOrPath.replace(/^https?:\/\/(?:www\.|cards\.)?avhishek\.in/i, '').split(/[?#]/)[0] || '/';
  if (path === '/' || path === '/home') return '/';
  if (path.startsWith('/card-reviews/')) {
    const slug = path.replace('/card-reviews/', '').replace(/\.html$/, '');
    return isSafeSlug(slug) ? `/cards/${slug}` : '/cards';
  }
  if (path === '/card-reviews' || path === '/portfolio') return '/cards';
  if (path.startsWith('/bank-accounts/')) {
    const slug = path.replace('/bank-accounts/', '').replace(/\.html$/, '');
    return isSafeSlug(slug) ? `/cards/${slug}?kind=account` : '/cards';
  }
  if (path.startsWith('/updates/')) {
    const slug = path.replace('/updates/', '').replace(/\.html$/, '');
    return isSafeSlug(slug) ? `/updates/${slug}` : '/';
  }
  if (path === '/updates') return '/';
  if (path.startsWith('/recap/')) {
    const slug = path.replace('/recap/', '').replace(/\.html$/, '');
    return isSafeSlug(slug) ? `/recap/${slug}` : '/recap/november-2026';
  }
  if (path === '/recap') return '/recap/november-2026';
  if (path === '/movie-offers') return '/offers?tab=movies';
  if (path === '/cred-slice-deals') return '/offers?tab=deals';
  if (path === '/pay-credit-card-bill') return '/tools/pay-bill';
  if (path === '/credit-card-upi-id') return '/tools/upi-id';
  if (path === '/bank-support' || path === '/support') return '/tools/support';
  if (path === '/calculator/loan-emi') return '/tools/loan-emi';
  if (path === '/calculator/no-cost-emi') return '/tools/no-cost-emi';
  if (path === '/tools/transaction-charges') return '/tools/tx-charges';
  if (path === '/tools') return '/tools';
  if (path === '/about') return '/legal/about';
  if (path === '/privacy') return '/legal/privacy';
  if (path === '/disclaimer') return '/legal/disclaimer';
  return null;
}

export function bankInitials(name: string): string {
  const words = name
    .replace(/small finance bank|mahindra bank|india|bank/gi, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length >= 2) return `${words[0]?.[0] ?? ''}${words[1]?.[0] ?? ''}`.toUpperCase();
  return name.slice(0, 2).toUpperCase();
}
