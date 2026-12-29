#!/usr/bin/env node
/**
 * Build-time single-source-of-truth sync script:
 * Reads `theavhishek/abhishek-credit-cards` (read-only!) and emits clean,
 * versioned JSON snapshots under `src/data/generated/` for offline-first
 * rendering in the Avhishek mobile app.
 *
 * At runtime, the mobile app fetches fresh JSON/Markdown over HTTPS directly
 * from https://avhishek.in and GitHub raw content with ETag + Zod validation,
 * falling back cleanly to these generated snapshots.
 *
 * Usage:
 *   AVHISHEK_SITE_DIR=/path/to/abhishek-credit-cards node scripts/sync-website-data.mjs
 */
import { Buffer } from 'node:buffer';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const APP_ROOT = process.cwd();
const siteArgIdx = process.argv.indexOf('--source');
const SITE_DIR = (siteArgIdx >= 0 && process.argv[siteArgIdx + 1]) || process.env.AVHISHEK_SITE_DIR;

if (!SITE_DIR || !fs.existsSync(SITE_DIR)) {
  console.error(
    'Missing website repo path. Pass --source /path/to/abhishek-credit-cards or set AVHISHEK_SITE_DIR.',
  );
  process.exit(1);
}

const OUT_DIR = path.join(APP_ROOT, 'src', 'data', 'generated');
fs.mkdirSync(OUT_DIR, { recursive: true });

function loadGlobal(relPath) {
  const full = path.join(SITE_DIR, relPath);
  const code = fs.readFileSync(full, 'utf8');
  const ctx = { window: {}, self: {}, module: { exports: {} }, exports: {} };
  ctx.self = ctx.window;
  vm.runInNewContext(code, ctx, { timeout: 5000, filename: relPath });
  return Object.keys(ctx.window).length ? ctx.window : ctx.module.exports;
}

function decodeHtml(str = '') {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&#8377;/g, '₹')
    .replace(/&rsquo;/g, '’')
    .replace(/&lsquo;/g, '‘')
    .replace(/&rdquo;/g, '”')
    .replace(/&ldquo;/g, '“')
    .replace(/&ndash;/g, '–')
    .replace(/&mdash;/g, '—')
    .replace(/&middot;/g, '·')
    .replace(/&times;/g, '×')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
}

function stripTags(htmlStr = '') {
  return decodeHtml(
    htmlStr
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(p|div|li|tr|h[1-6])>/gi, '\n')
      .replace(/<[^>]+>/g, ' ')
      .replace(/[ \t]+/g, ' ')
      .replace(/\n[ \t]+/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim(),
  );
}

function cleanLine(str = '') {
  return decodeHtml(str.replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
}

function absolutizeUrl(url = '') {
  if (!url) return '';
  if (/^https?:\/\//i.test(url)) return url;
  if (url.startsWith('/')) return `https://avhishek.in${url}`;
  return `https://avhishek.in/${url}`;
}

function extractMain(html) {
  const m = html.match(/<main[^>]*>([\s\S]*?)<\/main>/i);
  if (m) return m[1];
  const a = html.match(/<article[^>]*>([\s\S]*?)<\/article>/i);
  return a ? a[1] : html;
}

function extractJsonLd(html) {
  const out = [];
  const re = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = re.exec(html))) {
    try {
      out.push(JSON.parse(m[1]));
    } catch {
      // ignore malformed blocks
    }
  }
  return out;
}

function parseTableHtml(tableHtml) {
  const rows = [];
  const rowRe = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
  let rm;
  while ((rm = rowRe.exec(tableHtml))) {
    const cells = [];
    const cellRe = /<(t[hd])[^>]*>([\s\S]*?)<\/\1>/gi;
    let cm;
    while ((cm = cellRe.exec(rm[1]))) {
      cells.push(cleanLine(cm[2]));
    }
    if (cells.length > 0 && cells.some((c) => c.length > 0)) {
      rows.push(cells);
    }
  }
  return rows;
}

function parseSectionsFromMain(mainHtml) {
  // Remove interactive calculators, newsletter widgets, nav chrome, SVG icons
  let cleaned = mainHtml
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<svg[\s\S]*?<\/svg>/gi, '')
    .replace(/<form[\s\S]*?<\/form>/gi, '')
    .replace(/<nav[\s\S]*?<\/nav>/gi, '')
    .replace(/<aside[^>]*class="[^"]*(?:follow|newsletter|toc)[^"]*"[^>]*>[\s\S]*?<\/aside>/gi, '');

  const sections = [];
  const h2Parts = cleaned.split(/(?=<h2[^>]*>)/i);

  for (let i = 0; i < h2Parts.length; i++) {
    const chunk = h2Parts[i];
    const h2Match = chunk.match(/^<h2[^>]*>([\s\S]*?)<\/h2>([\s\S]*)$/i);
    if (!h2Match) continue;
    const heading = cleanLine(h2Match[1]);
    if (!heading) continue;
    if (
      /whatsapp|get updates|get card updates|latest reviews|deals and help|tools|reviews and news/i.test(
        heading,
      )
    ) {
      continue;
    }
    const body = h2Match[2];
    const blocks = [];

    // Extract tables, lists, paragraphs, and external links in rough order
    const tokenRe = /<(table|ul|ol|p|h3|blockquote)[^>]*>([\s\S]*?)<\/\1>/gi;
    let tm;
    const seen = new Set();
    while ((tm = tokenRe.exec(body))) {
      const tag = tm[1].toLowerCase();
      const inner = tm[2];
      if (tag === 'table') {
        const rows = parseTableHtml(inner);
        if (rows.length >= 2) {
          blocks.push({ kind: 'table', headers: rows[0], rows: rows.slice(1) });
        }
      } else if (tag === 'ul' || tag === 'ol') {
        const items = [];
        const liRe = /<li[^>]*>([\s\S]*?)<\/li>/gi;
        let lm;
        while ((lm = liRe.exec(inner))) {
          const text = cleanLine(lm[1]);
          const linkMatch = lm[1].match(/href=["'](https?:\/\/[^"']+)["']/i);
          if (text && !seen.has(text)) {
            seen.add(text);
            items.push(linkMatch ? { text, url: decodeHtml(linkMatch[1]) } : { text });
          }
        }
        if (items.length > 0) {
          blocks.push({ kind: 'list', items: items.slice(0, 40) });
        }
      } else if (tag === 'h3') {
        const text = cleanLine(inner);
        if (text) blocks.push({ kind: 'subheading', text });
      } else if (tag === 'blockquote') {
        const text = cleanLine(inner);
        if (text) blocks.push({ kind: 'callout', text });
      } else if (tag === 'p') {
        const text = cleanLine(inner);
        if (text && text.length >= 6 && !seen.has(text)) {
          seen.add(text);
          blocks.push({ kind: 'paragraph', text });
        }
      }
    }

    // Preserve external links (including affiliate linkzip.in URLs verbatim!)
    const links = [];
    const seenUrls = new Set();
    const aRe = /<a[^>]*href=["'](https?:\/\/[^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
    let am;
    while ((am = aRe.exec(body))) {
      const url = decodeHtml(am[1]);
      const label = cleanLine(am[2]);
      if (
        !seenUrls.has(url) &&
        label &&
        !/whatsapp\.com|x\.com|twitter\.com|desidime|technofino|googletagmanager/i.test(url)
      ) {
        seenUrls.add(url);
        links.push({ label: label.slice(0, 90), url });
      }
    }

    if (blocks.length > 0 || links.length > 0) {
      sections.push({
        id: heading
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, ''),
        heading,
        blocks: blocks.slice(0, 60),
        links: links.slice(0, 20),
      });
    }
  }

  return sections;
}

function parseFaqsFromJsonLd(jlds) {
  const faqs = [];
  for (const doc of jlds) {
    const graph = doc['@graph'] ? doc['@graph'] : [doc];
    for (const node of graph) {
      if (node && node['@type'] === 'FAQPage' && Array.isArray(node.mainEntity)) {
        for (const q of node.mainEntity) {
          const question = decodeHtml(q.name || '').trim();
          const answer = stripTags(q.acceptedAnswer?.text || '');
          if (question && answer) {
            faqs.push({ question, answer });
          }
        }
      }
    }
  }
  return faqs;
}

function extractCardMeta(slug, html, fallbackMeta, kind) {
  const jlds = extractJsonLd(html);
  const main = extractMain(html);
  const h1Match = main.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  const title = h1Match ? cleanLine(h1Match[1]) : fallbackMeta?.title || slug;
  const descMatch = html.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']+)["']/i);
  const summary = descMatch ? decodeHtml(descMatch[1]).trim() : fallbackMeta?.excerpt || '';

  let datePublished = fallbackMeta?.date || '';
  let dateModified = fallbackMeta?.date || '';
  for (const doc of jlds) {
    const graph = doc['@graph'] ? doc['@graph'] : [doc];
    for (const node of graph) {
      if (node?.datePublished && !datePublished)
        datePublished = String(node.datePublished).slice(0, 10);
      if (node?.dateModified) dateModified = String(node.dateModified).slice(0, 10);
    }
  }

  const sections = parseSectionsFromMain(main);
  const faqs = parseFaqsFromJsonLd(jlds);

  // Preserve affiliate / apply links verbatim from "Apply" section or linkzip.in
  const applyLinks = [];
  const seenApply = new Set();
  for (const sec of sections) {
    if (/apply/i.test(sec.heading)) {
      for (const l of sec.links) {
        if (!seenApply.has(l.url)) {
          seenApply.add(l.url);
          applyLinks.push(l);
        }
      }
    }
  }
  if (applyLinks.length === 0) {
    const lzRe = /<a[^>]*href=["'](https?:\/\/linkzip\.in\/[^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
    let lm;
    while ((lm = lzRe.exec(main))) {
      const url = decodeHtml(lm[1]);
      if (!seenApply.has(url)) {
        seenApply.add(url);
        applyLinks.push({ label: cleanLine(lm[2]) || 'Apply', url });
      }
    }
  }

  // Extract official source links
  const officialSources = [];
  const seenSrc = new Set();
  for (const sec of sections) {
    if (/official source|sources/i.test(sec.heading)) {
      for (const l of sec.links) {
        if (!seenSrc.has(l.url) && !/linkzip\.in/i.test(l.url)) {
          seenSrc.add(l.url);
          officialSources.push(l);
        }
      }
    }
  }

  // Extract quick verdict snippet
  const verdictSec = sections.find((s) => /verdict/i.test(s.heading));
  const verdict = verdictSec?.blocks.find((b) => b.kind === 'paragraph')?.text || '';

  // Extract joining/annual fee lines only from genuine structured fee content
  let feeText = '';
  const isFeeBoilerplate = (txt) =>
    /bill payment guide|helplines and complaint|paying this card from another bank|from .*mitc of/i.test(
      txt,
    );
  const looksLikeFeeSpec = (txt) =>
    /(?:joining|annual|renewal|lifetime free|ltf|no fee|waiver|₹\s*[\d,]+)/i.test(txt);
  for (const sec of sections) {
    if (/fee|charge|waiver/i.test(sec.heading)) {
      const t = sec.blocks.find((b) => b.kind === 'table');
      if (t && t.rows.length > 0) {
        const feeRows = t.rows.filter((r) => looksLikeFeeSpec(r.join(' ')));
        const pick = (feeRows.length > 0 ? feeRows : t.rows).slice(0, 2);
        const joined = pick.map((r) => r.slice(0, 2).join(': ')).join(' · ');
        if (!isFeeBoilerplate(joined) && looksLikeFeeSpec(joined)) {
          feeText = joined;
          break;
        }
      }
      const p = sec.blocks.find(
        (b) => b.kind === 'paragraph' && looksLikeFeeSpec(b.text) && !isFeeBoilerplate(b.text),
      );
      if (p) {
        if (p.text.length <= 160) {
          feeText = p.text;
        } else {
          const cut = p.text.slice(0, 155);
          const sentenceEnd = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf(' · '));
          feeText =
            sentenceEnd > 60
              ? cut.slice(0, sentenceEnd + 1)
              : `${cut.slice(0, Math.max(60, cut.lastIndexOf(' ')))}…`;
        }
        break;
      }
    }
  }

  // Detect bank logo referenced in the page
  const logoMatch = main.match(/\/assets\/bank-logos\/([a-z0-9._-]+)/i);
  const cardImgMatch = html.match(
    /<meta[^>]*property=["']og:image["'][^>]*content=["']([^"']+)["']/i,
  );
  const reviewImg = fallbackMeta?.image?.src
    ? absolutizeUrl(fallbackMeta.image.src)
    : cardImgMatch
      ? absolutizeUrl(cardImgMatch[1])
      : '';

  // Derive card type / tags strictly from actual title/category/text
  const hay = `${title} ${fallbackMeta?.category || ''} ${summary}`.toLowerCase();
  const tags = [];
  if (kind === 'account') tags.push('Bank Account');
  else if (/debit/.test(hay)) tags.push('Debit');
  else tags.push('Credit');
  if (/cashback/.test(hay)) tags.push('Cashback');
  if (/rupay|upi/.test(hay)) tags.push('RuPay / UPI');
  if (/zero forex|forex markup|travel|lounge/.test(hay)) tags.push('Travel / Forex');
  if (/lifetime free|ltf|no joining or annual fee|free\b/.test(hay)) tags.push('Free / LTF');
  if (/movie|bookmyshow|pvr|entertainment/.test(hay)) tags.push('Movies');
  if (/pre-launch/.test(hay)) tags.push('Pre-launch');

  const canonicalPath = kind === 'account' ? `/bank-accounts/${slug}` : `/card-reviews/${slug}`;

  return {
    id: slug,
    slug,
    kind,
    title,
    shortTitle: fallbackMeta?.title || title,
    category: fallbackMeta?.category || (kind === 'account' ? 'Banking' : 'Review'),
    summary: fallbackMeta?.excerpt || summary,
    verdict,
    feeSummary: feeText,
    date: datePublished,
    updated: dateModified || datePublished,
    readTime:
      fallbackMeta?.readTime || Math.max(3, Math.round(stripTags(main).split(/\s+/).length / 220)),
    imageUrl: reviewImg,
    bankLogoUrl: logoMatch ? `https://avhishek.in/assets/bank-logos/${logoMatch[1]}` : '',
    canonicalUrl: `https://avhishek.in${canonicalPath}`,
    tags,
    applyLinks,
    officialSources,
    faqs,
    hasAffiliate: applyLinks.some((l) => /linkzip\.in|ref=|utm_|aff/i.test(l.url)),
    sections: sections.filter((s) => !/official source|apply for/i.test(s.heading)).slice(0, 14),
  };
}

const filesWritten = {};
function writeJson(name, data) {
  const full = path.join(OUT_DIR, name);
  const content = JSON.stringify(data, null, 2) + '\n';
  fs.writeFileSync(full, content, 'utf8');
  const hash = crypto.createHash('sha256').update(content).digest('hex').slice(0, 16);
  filesWritten[name] = { bytes: Buffer.byteLength(content, 'utf8'), sha256: hash };
}

// 1. Owner's card portfolio (53 cards, 22 banks)
const portfolio = loadGlobal('assets/data.js').PORTFOLIO_DATA;
writeJson('portfolio.json', portfolio);

// 2. Bank support directory (26 issuers)
const support = loadGlobal('assets/support-data.js').SUPPORT_CONTACTS;
writeJson('support.json', { issuers: support });

// 3. Pay bill details (26 issuers) + UPI methods
const payMod = loadGlobal('assets/pay-data.js');
writeJson('pay-methods.json', {
  checked: payMod.PAY_CHECKED || '',
  bbpsChecked: payMod.PAY_BBPS_CHECKED || '',
  bbpsOthers: payMod.PAY_BBPS_OTHERS || [],
  methods: payMod.PAY_METHODS || {},
});

// 4. Movie offers (229 offers + platforms + issuers + cardArt)
const movieOffers = loadGlobal('assets/movie-offers-data.js').MOVIE_OFFERS;
writeJson('movie-offers.json', movieOffers);

// 5. Daily deals (keep latest 10 CRED drops + latest 4 slice drops in offline seed)
const allDeals = loadGlobal('assets/deals-data.js').DAILY_DEALS;
const credDrops = allDeals.drops
  .filter((d) => d.source === 'cred')
  .sort((a, b) => b.date.localeCompare(a.date))
  .slice(0, 10);
const sliceDrops = allDeals.drops
  .filter((d) => d.source === 'slice')
  .sort((a, b) => b.date.localeCompare(a.date))
  .slice(0, 4);
writeJson('deals.json', {
  updated: allDeals.updated,
  totalDropsInSource: allDeals.drops.length,
  drops: [...sliceDrops, ...credDrops],
});

// 6. EMI issuer rules
const emiIssuers = loadGlobal('assets/emi-issuers.js').EMI_ISSUERS;
writeJson('emi-issuers.json', emiIssuers);

// 7. Transaction charges (raw schema + compiled core data)
const txCharges = loadGlobal('assets/tx-charges-data.js').TX_CHARGES;
const txRaw = JSON.parse(
  fs.readFileSync(path.join(SITE_DIR, 'data/transaction-charges/transaction-charges.json'), 'utf8'),
);
writeJson('tx-charges.json', {
  ...txCharges,
  validationCases: txRaw.validation_cases || [],
});

// 8. Updates index + Markdown bodies (for offline reading!)
const updatesIndex = JSON.parse(
  fs.readFileSync(path.join(SITE_DIR, 'assets/updates-index.json'), 'utf8'),
);
const updatesEnriched = (updatesIndex.items || []).map((item) => {
  const mdPath = path.join(SITE_DIR, 'content/updates', `${item.slug}.md`);
  let bodyMarkdown = '';
  if (fs.existsSync(mdPath)) {
    const raw = fs.readFileSync(mdPath, 'utf8');
    bodyMarkdown = raw.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '').trim();
  }
  return {
    ...item,
    canonicalUrl: `https://avhishek.in/updates/${item.slug}`,
    image: item.image?.src ? { ...item.image, src: absolutizeUrl(item.image.src) } : item.image,
    tile: item.tile?.logo ? { ...item.tile, logo: absolutizeUrl(item.tile.logo) } : item.tile,
    bodyMarkdown,
  };
});
writeJson('updates.json', {
  schemaVersion: 1,
  count: updatesEnriched.length,
  items: updatesEnriched,
});

// 9. Search index
const searchIndex = JSON.parse(
  fs.readFileSync(path.join(SITE_DIR, 'assets/search-index.json'), 'utf8'),
);
writeJson('search-index.json', searchIndex);

// 10. Reviews (18 card/debit reviews + 2 bank account reviews)
const blogDataSrc = fs.readFileSync(
  path.join(SITE_DIR, 'src/card-reviews/blog-grid-data.ts'),
  'utf8',
);
const arrMatch = blogDataSrc.match(/export const [\w]+(?::[\s\S]*?)?=\s*(\[[\s\S]*\]);?/);
let blogGrid = [];
if (arrMatch) {
  try {
    blogGrid = JSON.parse(arrMatch[1]);
  } catch {
    blogGrid = vm.runInNewContext(`(${arrMatch[1]})`, {});
  }
}
const blogBySlug = Object.fromEntries(blogGrid.map((r) => [r.id, r]));

const reviews = [];
const reviewDir = path.join(SITE_DIR, 'card-reviews');
for (const file of fs
  .readdirSync(reviewDir)
  .filter((f) => f.endsWith('.html'))
  .sort()) {
  const slug = file.replace(/\.html$/, '');
  const html = fs.readFileSync(path.join(reviewDir, file), 'utf8');
  reviews.push(extractCardMeta(slug, html, blogBySlug[slug], 'card'));
}
const acctDir = path.join(SITE_DIR, 'bank-accounts');
for (const file of fs
  .readdirSync(acctDir)
  .filter((f) => f.endsWith('.html'))
  .sort()) {
  const slug = file.replace(/\.html$/, '');
  const html = fs.readFileSync(path.join(acctDir, file), 'utf8');
  reviews.push(extractCardMeta(slug, html, blogBySlug[slug], 'account'));
}
reviews.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
writeJson('reviews.json', { count: reviews.length, items: reviews });

// 11. Monthly Recaps
const recaps = [];
const recapDir = path.join(SITE_DIR, 'recap');
if (fs.existsSync(recapDir)) {
  for (const file of fs
    .readdirSync(recapDir)
    .filter((f) => f.endsWith('.html'))
    .sort()) {
    const slug = file.replace(/\.html$/, '');
    const html = fs.readFileSync(path.join(recapDir, file), 'utf8');
    const main = extractMain(html);
    const h1 = main.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
    const descMatch = html.match(
      /<meta[^>]*name=["']description["'][^>]*content=["']([^"']+)["']/i,
    );
    recaps.push({
      slug,
      title: h1 ? cleanLine(h1[1]) : slug,
      summary: descMatch ? decodeHtml(descMatch[1]).trim() : '',
      canonicalUrl: `https://avhishek.in/recap/${slug}`,
      sections: parseSectionsFromMain(main).slice(0, 8),
    });
  }
}
writeJson('recaps.json', { count: recaps.length, items: recaps });

// 12. Legal pages (About, Privacy, Disclaimer, Links)
const legal = {};
for (const page of ['about', 'privacy', 'disclaimer']) {
  const p = path.join(SITE_DIR, `${page}.html`);
  if (!fs.existsSync(p)) continue;
  const html = fs.readFileSync(p, 'utf8');
  const main = extractMain(html);
  const h1 = main.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  legal[page] = {
    slug: page,
    title: h1 ? cleanLine(h1[1]) : page,
    canonicalUrl: `https://avhishek.in/${page}`,
    sections: parseSectionsFromMain(main),
  };
}
writeJson('legal.json', legal);

// 13. Copy card-thumbs (.webp) into app assets for instant offline display
const thumbsSrc = path.join(SITE_DIR, 'assets', 'card-thumbs');
const thumbsDst = path.join(APP_ROOT, 'assets', 'card-thumbs');
fs.mkdirSync(thumbsDst, { recursive: true });
let thumbCount = 0;
if (fs.existsSync(thumbsSrc)) {
  for (const f of fs.readdirSync(thumbsSrc).filter((x) => x.endsWith('.webp'))) {
    fs.copyFileSync(path.join(thumbsSrc, f), path.join(thumbsDst, f));
    thumbCount += 1;
  }
}

// 14. Sync manifest
const manifest = {
  schemaVersion: 1,
  sourceRepo: 'theavhishek/abhishek-credit-cards',
  siteBaseUrl: 'https://avhishek.in',
  generatedAt: new Date().toISOString(),
  counts: {
    portfolioCards: portfolio.cards.length,
    reviews: reviews.length,
    updates: updatesEnriched.length,
    supportIssuers: Object.keys(support).length,
    payIssuers: Object.keys(payMod.PAY_METHODS || {}).length,
    movieOffers: movieOffers.offers.length,
    dealsDropsBundled: credDrops.length + sliceDrops.length,
    emiIssuers: emiIssuers.issuers.length,
    txChargeRules: Object.keys(txCharges.rules || {}).length,
    recaps: recaps.length,
    cardThumbsCopied: thumbCount,
  },
  files: filesWritten,
};
writeJson('manifest.json', manifest);
console.log('Synced website snapshot cleanly:', JSON.stringify(manifest.counts));
