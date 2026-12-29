import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import {
  loadFirebaseAppletConfig,
  recalculateOrderOnServer,
  verifyOrderExistsInFirestore,
} from './server/catalogLookup.ts';
import {
  dispatchCustomRequestEmails,
  dispatchOrderEmails,
  dispatchSupportHandoffEmail,
  getAllDeliveryStatuses,
  getEmailProviderStatus,
  getOwnerNotificationEmail,
  type CustomRequestEmailPayload,
  type OrderEmailPayload,
} from './server/email.ts';
import { PRODUCTS as BUNDLED_PRODUCTS, SECTIONS as BUNDLED_SECTIONS } from './src/data/catalog.ts';
import { getActivePaymentAdapter } from './server/payments/adapter.ts';
import { escapeXml, isTurnstileConfigured, verifyTurnstileToken } from './server/security.ts';
import { runSupportChat, type SupportChatMessage } from './server/supportAgent.ts';

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(express.json({ limit: '512kb' }));

// Security headers compatible with Google Sign-In popup & AI Studio iframe preview
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  next();
});

// Bounded sliding-window per-IP rate limiter
const rateBuckets = new Map<string, number[]>();
function createRateLimiter(maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const key = `${req.path}:${req.ip || 'unknown'}`;
    const now = Date.now();
    const hits = (rateBuckets.get(key) ?? []).filter((ts) => now - ts < windowMs);
    if (hits.length >= maxRequests) {
      res.status(429).json({ error: 'Too many requests. Please wait a moment and try again.' });
      return;
    }
    hits.push(now);
    if (rateBuckets.size > 2000) {
      const oldest = rateBuckets.keys().next().value;
      if (oldest) rateBuckets.delete(oldest);
    }
    rateBuckets.set(key, hits);
    next();
  };
}

function isValidEmail(val: unknown): val is string {
  return typeof val === 'string' && val.length >= 5 && val.length <= 160 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim());
}

function cleanStr(val: unknown, maxLen: number): string {
  return typeof val === 'string' ? val.trim().slice(0, maxLen) : '';
}

// Verify Firebase ID token via Google Identity Toolkit REST endpoint (zero firebase-admin IAM required)
async function requireOwnerAdmin(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Owner authentication required.' });
    return;
  }
  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken || idToken.length > 4096) {
    res.status(401).json({ error: 'Invalid authentication token.' });
    return;
  }
  try {
    const cfg = loadFirebaseAppletConfig();
    const lookupRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(cfg.apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
        signal: AbortSignal.timeout(5000),
      }
    );
    if (!lookupRes.ok) {
      res.status(401).json({ error: 'Session verification failed.' });
      return;
    }
    const data = (await lookupRes.json()) as {
      users?: Array<{ email?: string; emailVerified?: boolean }>;
    };
    const user = data.users?.[0];
    const ownerEmail = getOwnerNotificationEmail().toLowerCase();
    if (!user || user.emailVerified !== true || user.email?.toLowerCase() !== ownerEmail) {
      res.status(403).json({ error: 'Access restricted to the store owner account.' });
      return;
    }
    next();
  } catch {
    res.status(401).json({ error: 'Unable to verify owner session.' });
  }
}

// ── Public Health & Payment Adapter Metadata ──

app.get('/api/health/email', (_req, res) => {
  res.json(getEmailProviderStatus());
});

// Public-only config (Site Key is intentionally public; TURNSTILE_SECRET_KEY stays strictly server-side)
app.get('/api/security/public-config', (_req, res) => {
  const siteKey =
    process.env.VITE_TURNSTILE_SITE_KEY?.trim() ||
    process.env.TURNSTILE_SITE_KEY?.trim() ||
    null;
  res.json({
    turnstileSiteKey: siteKey,
    turnstileEnforced: isTurnstileConfigured(),
  });
});

// ── Dynamic SEO: robots.txt & sitemap.xml ──

function resolvePublicOrigin(req: Request): string {
  const configured = process.env.APP_URL?.trim();
  if (configured && /^https?:\/\//i.test(configured)) {
    return configured.replace(/\/+$/, '');
  }
  const proto = req.protocol || 'https';
  const host = req.get('host') || `localhost:${PORT}`;
  return `${proto}://${host}`.replace(/\/+$/, '');
}

const SITEMAP_LOCALES = ['en', 'en-GB', 'en-AU', 'el', 'ro', 'ru', 'sr', 'ar', 'ur'];

app.get('/robots.txt', (req, res) => {
  const origin = resolvePublicOrigin(req);
  const body = [
    'User-agent: *',
    'Allow: /',
    'Disallow: /api/',
    'Disallow: /cart',
    'Disallow: /checkout',
    'Disallow: /order-confirmation',
    'Disallow: /track',
    'Disallow: /studio-owner',
    `Sitemap: ${origin}/sitemap.xml`,
    '',
  ].join('\n');
  res.type('text/plain').send(body);
});

app.get('/sitemap.xml', (req, res) => {
  const origin = resolvePublicOrigin(req);
  const today = new Date().toISOString().slice(0, 10);

  const staticPaths = [
    '/',
    '/#/products',
    '/#/custom-design',
    '/#/size-guide',
    '/#/contact',
    '/#/shipping',
    '/#/returns',
    '/#/privacy',
    '/#/terms',
  ];

  const sectionPaths = BUNDLED_SECTIONS.map((s) => `/#/products/${encodeURIComponent(s.slug)}`);
  const productPaths = BUNDLED_PRODUCTS.map((p) => `/#/product/${encodeURIComponent(p.slug)}`);
  const allPaths = [...staticPaths, ...sectionPaths, ...productPaths];

  const urlNodes = allPaths
    .map((p) => {
      const loc = `${origin}${p}`;
      const priority = p === '/' ? '1.0' : p.startsWith('/#/products') ? '0.8' : p.startsWith('/#/product/') ? '0.7' : '0.5';
      const alternates = SITEMAP_LOCALES.map(
        (lang) =>
          `    <xhtml:link rel="alternate" hreflang="${escapeXml(lang)}" href="${escapeXml(`${origin}/?lang=${lang}`)}" />`
      ).join('\n');
      return [
        '  <url>',
        `    <loc>${escapeXml(loc)}</loc>`,
        `    <lastmod>${today}</lastmod>`,
        `    <priority>${priority}</priority>`,
        p === '/' ? alternates : '',
        '  </url>',
      ]
        .filter(Boolean)
        .join('\n');
    })
    .join('\n');

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    urlNodes,
    '</urlset>',
    '',
  ].join('\n');

  res.type('application/xml').send(xml);
});

app.get('/api/payments/active', (_req, res) => {
  const adapter = getActivePaymentAdapter();
  res.json({
    id: adapter.id,
    label: adapter.label,
    description: adapter.description,
  });
});

// ── Server-Side Price & Discount Recalculation ──

app.post('/api/orders/calculate', createRateLimiter(30, 60_000), async (req, res) => {
  const body = req.body as { items?: Array<{ slug: string; quantity: number }>; orderRef?: string; customerEmail?: string; customerName?: string };
  const result = await recalculateOrderOnServer(body?.items ?? []);
  if (!result.ok) {
    res.status(400).json({ error: result.error });
    return;
  }

  const adapter = getActivePaymentAdapter();
  const payment = await adapter.createPaymentIntent({
    orderRef: cleanStr(body?.orderRef, 20) || 'SA-PENDING',
    amountEur: result.subtotalEur,
    customerEmail: cleanStr(body?.customerEmail, 160),
    customerName: cleanStr(body?.customerName, 120),
  });

  res.json({
    items: result.items,
    subtotalEur: result.subtotalEur,
    itemCount: result.itemCount,
    payment,
  });
});

// ── Order & Custom Request Email Dispatch (strictly validates inputs & recalculates order totals) ──

app.post('/api/notify/order', createRateLimiter(12, 60_000), async (req, res) => {
  const body = req.body as {
    orderRef?: unknown;
    items?: Array<{ slug?: unknown; quantity?: unknown }>;
    customer?: Partial<OrderEmailPayload['customer']>;
    turnstileToken?: unknown;
  };
  const turnstile = await verifyTurnstileToken(body?.turnstileToken, req.ip);
  if (!turnstile.ok) {
    res.status(403).json({ error: turnstile.error });
    return;
  }
  const orderRef = cleanStr(body?.orderRef, 16).toUpperCase();
  if (!/^SA-[A-Z0-9]{6,10}$/.test(orderRef)) {
    res.status(400).json({ error: 'Invalid order reference.' });
    return;
  }
  const c = body?.customer;
  if (
    !c ||
    !cleanStr(c.fullName, 120) ||
    !isValidEmail(c.email) ||
    !cleanStr(c.country, 80) ||
    !cleanStr(c.city, 80) ||
    !cleanStr(c.address, 240)
  ) {
    res.status(400).json({ error: 'Incomplete customer contact details.' });
    return;
  }

  const rawItems = Array.isArray(body?.items)
    ? body.items.map((i) => ({
        slug: typeof i?.slug === 'string' ? i.slug : '',
        quantity: Number(i?.quantity),
      }))
    : [];

  const recalc = await recalculateOrderOnServer(rawItems);
  if (!recalc.ok) {
    res.status(400).json({ error: recalc.error });
    return;
  }

  const orderVerified = await verifyOrderExistsInFirestore(orderRef, recalc.subtotalEur);
  if (!orderVerified) {
    res.status(404).json({ error: 'Order reference could not be verified in the database.' });
    return;
  }

  const delivery = await dispatchOrderEmails({
    orderRef,
    items: recalc.items.map((i) => ({
      name: i.name,
      code: i.code,
      quantity: i.quantity,
      unitPriceEur: i.unitPriceEur,
      lineTotalEur: i.lineTotalEur,
    })),
    subtotalEur: recalc.subtotalEur,
    customer: {
      fullName: cleanStr(c.fullName, 120),
      email: c.email.trim(),
      phone: cleanStr(c.phone, 40),
      country: cleanStr(c.country, 80),
      city: cleanStr(c.city, 80),
      postalCode: cleanStr(c.postalCode, 30),
      address: cleanStr(c.address, 240),
      notes: cleanStr(c.notes, 1000),
    },
  });

  res.json(delivery);
});

app.post('/api/notify/custom-request', createRateLimiter(12, 60_000), async (req, res) => {
  const body = req.body as Partial<CustomRequestEmailPayload> & { turnstileToken?: unknown };
  const turnstile = await verifyTurnstileToken(body?.turnstileToken, req.ip);
  if (!turnstile.ok) {
    res.status(403).json({ error: turnstile.error });
    return;
  }
  const requestRef = cleanStr(body?.requestRef, 16).toUpperCase();
  if (!/^CD-[A-Z0-9]{6,10}$/.test(requestRef)) {
    res.status(400).json({ error: 'Invalid custom request reference.' });
    return;
  }
  if (!cleanStr(body?.customerName, 120) || !isValidEmail(body?.customerEmail) || !cleanStr(body?.customerCountry, 80)) {
    res.status(400).json({ error: 'Incomplete customer contact details.' });
    return;
  }

  const allowedKeys = ['heightCm', 'chestCm', 'shouldersCm', 'sleeveCm', 'lengthCm', 'collarCm'];
  const cleanMeasurements: Record<string, string> = {};
  if (body?.measurements && typeof body.measurements === 'object') {
    for (const k of allowedKeys) {
      cleanMeasurements[k] = cleanStr((body.measurements as Record<string, unknown>)[k], 20);
    }
  }

  const delivery = await dispatchCustomRequestEmails({
    requestRef,
    garment: cleanStr(body?.garment, 100) || 'Custom Vestment',
    referenceProductCode: cleanStr(body?.referenceProductCode, 40) || undefined,
    fabric: cleanStr(body?.fabric, 80) || 'Not specified',
    primaryColor: cleanStr(body?.primaryColor, 80),
    embroideryColor: cleanStr(body?.embroideryColor, 80),
    measurements: cleanMeasurements,
    embroideryNotes: cleanStr(body?.embroideryNotes, 2000),
    customerName: cleanStr(body?.customerName, 120),
    customerEmail: body.customerEmail.trim(),
    customerPhone: cleanStr(body?.customerPhone, 40),
    customerCountry: cleanStr(body?.customerCountry, 80),
    referenceFileName: cleanStr(body?.referenceFileName, 200) || undefined,
    hasReferencePhoto: Boolean(body?.hasReferencePhoto),
  });

  res.json(delivery);
});

// ── Owner-Only Admin Email Alert & Retry Routes ──

app.get('/api/admin/email-status', createRateLimiter(60, 60_000), requireOwnerAdmin, (_req, res) => {
  res.json({
    provider: getEmailProviderStatus(),
    records: getAllDeliveryStatuses(),
  });
});

app.get('/api/admin/security-status', createRateLimiter(60, 60_000), requireOwnerAdmin, (_req, res) => {
  res.json({
    email: getEmailProviderStatus(),
    supportAiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    turnstileConfigured: isTurnstileConfigured(),
    appUrlConfigured: Boolean(process.env.APP_URL?.trim()),
  });
});

app.post('/api/admin/retry-email', createRateLimiter(30, 60_000), requireOwnerAdmin, async (req, res) => {
  const body = req.body as {
    kind?: 'order' | 'custom_request';
    order?: OrderEmailPayload;
    customRequest?: CustomRequestEmailPayload;
  };

  if (body?.kind === 'order' && body.order) {
    const o = body.order;
    const orderRef = cleanStr(o.orderRef, 16).toUpperCase();
    if (!/^SA-[A-Z0-9]{6,10}$/.test(orderRef) || !o.customer || !isValidEmail(o.customer.email)) {
      res.status(400).json({ error: 'Invalid order payload for retry.' });
      return;
    }
    const delivery = await dispatchOrderEmails(
      {
        orderRef,
        items: Array.isArray(o.items)
          ? o.items.slice(0, 25).map((i) => ({
              name: cleanStr(i.name, 140),
              code: cleanStr(i.code, 40) || undefined,
              quantity: Math.max(1, Math.min(20, Math.round(Number(i.quantity) || 1))),
              unitPriceEur: Math.max(0, Number(i.unitPriceEur) || 0),
              lineTotalEur: Math.max(0, Number(i.lineTotalEur) || 0),
            }))
          : [],
        subtotalEur: Math.max(0, Number(o.subtotalEur) || 0),
        customer: {
          fullName: cleanStr(o.customer.fullName, 120),
          email: o.customer.email.trim(),
          phone: cleanStr(o.customer.phone, 40),
          country: cleanStr(o.customer.country, 80),
          city: cleanStr(o.customer.city, 80),
          postalCode: cleanStr(o.customer.postalCode, 30),
          address: cleanStr(o.customer.address, 240),
          notes: cleanStr(o.customer.notes, 1000),
        },
      },
      { isRetry: true }
    );
    res.json(delivery);
    return;
  }

  if (body?.kind === 'custom_request' && body.customRequest) {
    const r = body.customRequest;
    const requestRef = cleanStr(r.requestRef, 16).toUpperCase();
    if (!/^CD-[A-Z0-9]{6,10}$/.test(requestRef) || !isValidEmail(r.customerEmail)) {
      res.status(400).json({ error: 'Invalid custom request payload for retry.' });
      return;
    }
    const delivery = await dispatchCustomRequestEmails(
      {
        requestRef,
        garment: cleanStr(r.garment, 100),
        referenceProductCode: cleanStr(r.referenceProductCode, 40) || undefined,
        fabric: cleanStr(r.fabric, 80),
        primaryColor: cleanStr(r.primaryColor, 80),
        embroideryColor: cleanStr(r.embroideryColor, 80),
        measurements: r.measurements && typeof r.measurements === 'object' ? r.measurements : {},
        embroideryNotes: cleanStr(r.embroideryNotes, 2000),
        customerName: cleanStr(r.customerName, 120),
        customerEmail: r.customerEmail.trim(),
        customerPhone: cleanStr(r.customerPhone, 40),
        customerCountry: cleanStr(r.customerCountry, 80),
        referenceFileName: cleanStr(r.referenceFileName, 200) || undefined,
        hasReferencePhoto: Boolean(r.hasReferencePhoto),
      },
      { isRetry: true }
    );
    res.json(delivery);
    return;
  }

  res.status(400).json({ error: 'Unsupported retry request.' });
});

// ── Customer Support Assistant (Gemini, catalog-grounded) & Email Handoff ──

app.post('/api/support/chat', createRateLimiter(15, 60_000), async (req, res) => {
  const body = req.body as {
    message?: unknown;
    history?: unknown;
    locale?: unknown;
  };
  const message = cleanStr(body?.message, 1000);
  if (!message) {
    res.status(400).json({ error: 'Please enter a question.' });
    return;
  }

  const rawHistory = Array.isArray(body?.history) ? body.history.slice(-8) : [];
  const history: SupportChatMessage[] = [];
  for (const entry of rawHistory) {
    if (!entry || typeof entry !== 'object') continue;
    const role = (entry as { role?: unknown }).role;
    const text = cleanStr((entry as { text?: unknown }).text, 800);
    if ((role === 'user' || role === 'assistant') && text) {
      history.push({ role, text });
    }
  }

  const locale = cleanStr(body?.locale, 12) || 'en';
  const result = await runSupportChat({ message, history, locale });
  if (!result.ok) {
    res.status(result.status).json({ error: result.error });
    return;
  }

  res.json({ reply: result.reply });
});

app.post('/api/support/handoff', createRateLimiter(6, 60_000), async (req, res) => {
  const body = req.body as {
    name?: unknown;
    email?: unknown;
    question?: unknown;
    locale?: unknown;
    transcript?: unknown;
    turnstileToken?: unknown;
  };
  const turnstile = await verifyTurnstileToken(body?.turnstileToken, req.ip);
  if (!turnstile.ok) {
    res.status(403).json({ error: turnstile.error });
    return;
  }
  const customerName = cleanStr(body?.name, 120);
  const question = cleanStr(body?.question, 2000);
  if (!customerName || !isValidEmail(body?.email) || !question) {
    res.status(400).json({ error: 'Please enter your name, a valid email address, and your question.' });
    return;
  }

  const rawTranscript = Array.isArray(body?.transcript) ? body.transcript.slice(-8) : [];
  const transcript: SupportChatMessage[] = [];
  for (const entry of rawTranscript) {
    if (!entry || typeof entry !== 'object') continue;
    const role = (entry as { role?: unknown }).role;
    const text = cleanStr((entry as { text?: unknown }).text, 800);
    if ((role === 'user' || role === 'assistant') && text) {
      transcript.push({ role, text });
    }
  }

  const outcome = await dispatchSupportHandoffEmail({
    customerName,
    customerEmail: body.email.trim(),
    locale: cleanStr(body?.locale, 12) || 'en',
    question,
    transcript,
  });

  res.status(outcome.ok ? 200 : 502).json(outcome);
});

// ── Vite Dev Middleware / Production Static Assets ──

async function startServer() {
  if (!IS_PROD) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir, { index: false }));
    app.use('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Stitch Auraa server listening on http://localhost:${PORT}`);
  });
}

void startServer();
