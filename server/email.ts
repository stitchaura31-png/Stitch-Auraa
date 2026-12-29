import nodemailer from 'nodemailer';

export type EmailDeliveryStatus = 'pending' | 'sent' | 'failed' | 'not_configured';

export interface EmailDeliveryRecord {
  ref: string;
  kind: 'order' | 'custom_request';
  emailStatus: EmailDeliveryStatus;
  emailAttempts: number;
  ownerNotified: boolean;
  customerNotified: boolean;
  lastError: string;
  lastAttemptAt: string;
  nextRetryAt: string | null;
}

export interface OrderEmailPayload {
  orderRef: string;
  items: Array<{
    name: string;
    code?: string;
    quantity: number;
    unitPriceEur: number;
    lineTotalEur: number;
  }>;
  subtotalEur: number;
  customer: {
    fullName: string;
    email: string;
    phone: string;
    country: string;
    city: string;
    postalCode: string;
    address: string;
    notes: string;
  };
}

export interface CustomRequestEmailPayload {
  requestRef: string;
  garment: string;
  referenceProductCode?: string;
  fabric: string;
  primaryColor: string;
  embroideryColor: string;
  measurements: Record<string, string>;
  embroideryNotes: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  customerCountry: string;
  referenceFileName?: string;
  hasReferencePhoto?: boolean;
}

const MAX_AUTO_RETRIES = 3;
const RETRY_DELAYS_MS = [60_000, 300_000, 900_000];
const MAX_TRACKED_RECORDS = 500;

const deliveryLog = new Map<string, EmailDeliveryRecord>();
const retryTimers = new Map<string, ReturnType<typeof setTimeout>>();

export function getOwnerNotificationEmail(): string {
  const configured = process.env.OWNER_NOTIFICATION_EMAIL?.trim();
  return configured && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(configured)
    ? configured
    : 'stitchaura31@gmail.com';
}

export function getEmailProviderStatus(): { configured: boolean; provider: 'resend' | 'smtp' | 'none' } {
  if (process.env.RESEND_API_KEY?.trim() && process.env.RESEND_FROM?.trim()) {
    return { configured: true, provider: 'resend' };
  }
  if (
    process.env.SMTP_HOST?.trim() &&
    process.env.SMTP_USER?.trim() &&
    process.env.SMTP_PASS?.trim()
  ) {
    return { configured: true, provider: 'smtp' };
  }
  return { configured: false, provider: 'none' };
}

function escapeHtml(input: string): string {
  return String(input ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeHeader(input: string): string {
  return String(input ?? '').replace(/[\r\n]+/g, ' ').trim().slice(0, 180);
}

function safeErrorMessage(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  // Never leak credentials, tokens, or auth headers into client/DB error strings
  return raw
    .replace(/(password|pass|token|secret|key|authorization)\s*[:=]\s*\S+/gi, '$1=[redacted]')
    .slice(0, 300);
}

async function sendSingleEmail(message: {
  to: string;
  subject: string;
  text: string;
  html: string;
  replyTo?: string;
}): Promise<void> {
  const status = getEmailProviderStatus();
  const safeTo = sanitizeHeader(message.to);
  const safeSubject = sanitizeHeader(message.subject);
  const safeReplyTo = message.replyTo ? sanitizeHeader(message.replyTo) : undefined;

  if (status.provider === 'resend') {
    const apiKey = process.env.RESEND_API_KEY!.trim();
    const from = process.env.RESEND_FROM!.trim();
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [safeTo],
        subject: safeSubject,
        text: message.text,
        html: message.html,
        ...(safeReplyTo ? { reply_to: safeReplyTo } : {}),
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      throw new Error(`Email provider rejected delivery (${res.status}): ${body.slice(0, 120)}`);
    }
    return;
  }

  if (status.provider === 'smtp') {
    const host = process.env.SMTP_HOST!.trim();
    const port = Number(process.env.SMTP_PORT || 587);
    const secure = process.env.SMTP_SECURE === 'true' || port === 465;
    const user = process.env.SMTP_USER!.trim();
    const pass = process.env.SMTP_PASS!.trim();
    const from = (process.env.SMTP_FROM || user).trim();

    const transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: { user, pass },
    });

    await transporter.sendMail({
      from,
      to: safeTo,
      subject: safeSubject,
      text: message.text,
      html: message.html,
      ...(safeReplyTo ? { replyTo: safeReplyTo } : {}),
    });
    return;
  }

  throw new Error('Transactional email provider is not configured on the server yet.');
}

function buildOrderEmails(payload: OrderEmailPayload) {
  const eur = (n: number) => `€${n.toFixed(2)}`;
  const itemLinesText = payload.items
    .map((i) => `- ${i.name}${i.code ? ` (${i.code})` : ''} × ${i.quantity} — ${eur(i.lineTotalEur)}`)
    .join('\n');

  const itemRowsHtml = payload.items
    .map(
      (i) =>
        `<tr>
          <td style="padding:8px 12px;border-bottom:1px solid #3f342f;color:#f3ede2;">${escapeHtml(i.name)}${i.code ? ` <span style="color:#d2ad5c;">(${escapeHtml(i.code)})</span>` : ''}</td>
          <td style="padding:8px 12px;border-bottom:1px solid #3f342f;color:#c9bfaf;text-align:center;">${escapeHtml(String(i.quantity))}</td>
          <td style="padding:8px 12px;border-bottom:1px solid #3f342f;color:#d2ad5c;text-align:right;">${escapeHtml(eur(i.lineTotalEur))}</td>
        </tr>`
    )
    .join('');

  const ownerText = [
    'A new order has been placed on your website.',
    '',
    `Order Reference: ${payload.orderRef}`,
    `Total (EUR, shipping confirmed separately): ${eur(payload.subtotalEur)}`,
    'Payment Method: Bank Transfer / Order Request',
    '',
    'Items:',
    itemLinesText,
    '',
    'Customer Details:',
    `Name: ${payload.customer.fullName}`,
    `Email: ${payload.customer.email}`,
    `Phone / WhatsApp: ${payload.customer.phone || 'Not provided'}`,
    `Address: ${payload.customer.address}, ${payload.customer.city} ${payload.customer.postalCode}, ${payload.customer.country}`,
    payload.customer.notes ? `Notes: ${payload.customer.notes}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const ownerHtml = `
    <div style="font-family:Georgia,serif;background:#2c231f;color:#f3ede2;padding:28px;max-width:620px;margin:0 auto;">
      <h2 style="color:#d2ad5c;margin:0 0 8px;">A new order has been placed on your website</h2>
      <p style="font-family:sans-serif;font-size:14px;color:#c9bfaf;margin:0 0 20px;">Order Reference: <strong style="color:#f3ede2;">${escapeHtml(payload.orderRef)}</strong></p>
      <table style="width:100%;border-collapse:collapse;font-family:sans-serif;font-size:13px;margin-bottom:18px;">
        <thead>
          <tr>
            <th style="text-align:left;padding:8px 12px;border-bottom:1px solid #d2ad5c;color:#d2ad5c;">Item</th>
            <th style="text-align:center;padding:8px 12px;border-bottom:1px solid #d2ad5c;color:#d2ad5c;">Qty</th>
            <th style="text-align:right;padding:8px 12px;border-bottom:1px solid #d2ad5c;color:#d2ad5c;">Line Total</th>
          </tr>
        </thead>
        <tbody>${itemRowsHtml}</tbody>
      </table>
      <p style="font-family:sans-serif;font-size:15px;color:#f3ede2;"><strong>Subtotal (EUR): ${escapeHtml(eur(payload.subtotalEur))}</strong></p>
      <div style="font-family:sans-serif;font-size:13px;color:#c9bfaf;border-top:1px solid #3f342f;padding-top:14px;margin-top:14px;line-height:1.6;">
        <p style="margin:0;"><strong style="color:#f3ede2;">Customer:</strong> ${escapeHtml(payload.customer.fullName)}</p>
        <p style="margin:0;"><strong style="color:#f3ede2;">Email:</strong> ${escapeHtml(payload.customer.email)}</p>
        <p style="margin:0;"><strong style="color:#f3ede2;">Phone / WhatsApp:</strong> ${escapeHtml(payload.customer.phone || 'Not provided')}</p>
        <p style="margin:0;"><strong style="color:#f3ede2;">Address:</strong> ${escapeHtml(`${payload.customer.address}, ${payload.customer.city} ${payload.customer.postalCode}, ${payload.customer.country}`)}</p>
        ${payload.customer.notes ? `<p style="margin:6px 0 0;"><strong style="color:#f3ede2;">Notes:</strong> ${escapeHtml(payload.customer.notes)}</p>` : ''}
      </div>
    </div>`;

  const customerText = [
    `Dear ${payload.customer.fullName},`,
    '',
    'Thank you for your order request with Stitch Auraa.',
    `Order Reference: ${payload.orderRef}`,
    `Items Subtotal (EUR): ${eur(payload.subtotalEur)}`,
    'Payment Method: Bank Transfer / Order Request',
    '',
    'Items requested:',
    itemLinesText,
    '',
    'Our studio will confirm availability, international shipping costs, and bank transfer instructions shortly.',
    'For questions, reply to this email or contact us on WhatsApp at +92 3336 343580.',
    '',
    'Stitch Auraa',
  ].join('\n');

  const customerHtml = `
    <div style="font-family:Georgia,serif;background:#2c231f;color:#f3ede2;padding:28px;max-width:620px;margin:0 auto;">
      <p style="font-family:sans-serif;font-size:12px;letter-spacing:0.12em;color:#d2ad5c;margin:0 0 8px;">STITCH AURAA</p>
      <h2 style="color:#f3ede2;margin:0 0 12px;">Order Request Received — ${escapeHtml(payload.orderRef)}</h2>
      <p style="font-family:sans-serif;font-size:14px;color:#c9bfaf;line-height:1.6;">Dear ${escapeHtml(payload.customer.fullName)}, thank you for your order request. We have recorded your items and will confirm availability, international shipping costs, and bank transfer instructions shortly.</p>
      <table style="width:100%;border-collapse:collapse;font-family:sans-serif;font-size:13px;margin:18px 0;">
        <thead>
          <tr>
            <th style="text-align:left;padding:8px 12px;border-bottom:1px solid #d2ad5c;color:#d2ad5c;">Item</th>
            <th style="text-align:center;padding:8px 12px;border-bottom:1px solid #d2ad5c;color:#d2ad5c;">Qty</th>
            <th style="text-align:right;padding:8px 12px;border-bottom:1px solid #d2ad5c;color:#d2ad5c;">Total</th>
          </tr>
        </thead>
        <tbody>${itemRowsHtml}</tbody>
      </table>
      <p style="font-family:sans-serif;font-size:15px;color:#d2ad5c;"><strong>Subtotal (EUR): ${escapeHtml(eur(payload.subtotalEur))}</strong></p>
      <p style="font-family:sans-serif;font-size:13px;color:#c9bfaf;border-top:1px solid #3f342f;padding-top:14px;margin-top:18px;">Questions? Write to ${escapeHtml(getOwnerNotificationEmail())} or message us on WhatsApp at +92 3336 343580.</p>
    </div>`;

  return { ownerText, ownerHtml, customerText, customerHtml };
}

function buildCustomRequestEmails(payload: CustomRequestEmailPayload) {
  const measurementLines = Object.entries(payload.measurements || {})
    .filter(([, val]) => Boolean(String(val ?? '').trim()))
    .map(([k, v]) => `${k.replace('Cm', ' (cm)')}: ${v}`)
    .join(', ');

  const ownerText = [
    'A new custom design request has been placed on your website.',
    '',
    `Reference: ${payload.requestRef}`,
    `Garment: ${payload.garment}`,
    payload.referenceProductCode ? `Catalog Reference: ${payload.referenceProductCode}` : '',
    `Fabric: ${payload.fabric}`,
    `Main Colour: ${payload.primaryColor || 'Not specified'}`,
    `Embroidery Thread: ${payload.embroideryColor || 'Not specified'}`,
    measurementLines ? `Measurements: ${measurementLines}` : '',
    payload.hasReferencePhoto
      ? `Reference Photo: Attached securely in Admin Console (${payload.referenceFileName || 'image'})`
      : '',
    payload.embroideryNotes ? `Notes: ${payload.embroideryNotes}` : '',
    '',
    'Customer Contact:',
    `Name: ${payload.customerName}`,
    `Email: ${payload.customerEmail}`,
    `Phone / WhatsApp: ${payload.customerPhone || 'Not provided'}`,
    `Country: ${payload.customerCountry}`,
  ]
    .filter(Boolean)
    .join('\n');

  const ownerHtml = `
    <div style="font-family:Georgia,serif;background:#2c231f;color:#f3ede2;padding:28px;max-width:620px;margin:0 auto;">
      <h2 style="color:#d2ad5c;margin:0 0 8px;">A new custom design request has been placed</h2>
      <p style="font-family:sans-serif;font-size:14px;color:#c9bfaf;margin:0 0 18px;">Reference: <strong style="color:#f3ede2;">${escapeHtml(payload.requestRef)}</strong></p>
      <div style="font-family:sans-serif;font-size:13px;color:#c9bfaf;line-height:1.7;">
        <p><strong style="color:#f3ede2;">Garment:</strong> ${escapeHtml(payload.garment)}</p>
        ${payload.referenceProductCode ? `<p><strong style="color:#f3ede2;">Catalog Ref:</strong> ${escapeHtml(payload.referenceProductCode)}</p>` : ''}
        <p><strong style="color:#f3ede2;">Fabric:</strong> ${escapeHtml(payload.fabric)}</p>
        <p><strong style="color:#f3ede2;">Colours:</strong> ${escapeHtml(payload.primaryColor || '—')} / ${escapeHtml(payload.embroideryColor || '—')}</p>
        ${measurementLines ? `<p><strong style="color:#f3ede2;">Measurements:</strong> ${escapeHtml(measurementLines)}</p>` : ''}
        ${payload.hasReferencePhoto ? `<p><strong style="color:#d2ad5c;">Reference Photo:</strong> Saved in your Admin Console (${escapeHtml(payload.referenceFileName || 'uploaded photo')})</p>` : ''}
        ${payload.embroideryNotes ? `<p><strong style="color:#f3ede2;">Embroidery Notes:</strong> ${escapeHtml(payload.embroideryNotes)}</p>` : ''}
        <hr style="border:none;border-top:1px solid #3f342f;margin:16px 0;" />
        <p><strong style="color:#f3ede2;">Customer:</strong> ${escapeHtml(payload.customerName)}</p>
        <p><strong style="color:#f3ede2;">Email:</strong> ${escapeHtml(payload.customerEmail)}</p>
        <p><strong style="color:#f3ede2;">Phone / WhatsApp:</strong> ${escapeHtml(payload.customerPhone || 'Not provided')}</p>
        <p><strong style="color:#f3ede2;">Country:</strong> ${escapeHtml(payload.customerCountry)}</p>
      </div>
    </div>`;

  const customerText = [
    `Dear ${payload.customerName},`,
    '',
    'Thank you for sending your custom design request to Stitch Auraa.',
    `Reference Number: ${payload.requestRef}`,
    `Garment: ${payload.garment} (${payload.fabric})`,
    '',
    'Our studio will review your measurements, embroidery notes, and any attached reference photo and reply with a quote in Euro (EUR).',
    'For questions, reply to this email or contact us on WhatsApp at +92 3336 343580.',
    '',
    'Stitch Auraa',
  ].join('\n');

  const customerHtml = `
    <div style="font-family:Georgia,serif;background:#2c231f;color:#f3ede2;padding:28px;max-width:620px;margin:0 auto;">
      <p style="font-family:sans-serif;font-size:12px;letter-spacing:0.12em;color:#d2ad5c;margin:0 0 8px;">STITCH AURAA</p>
      <h2 style="color:#f3ede2;margin:0 0 12px;">Custom Design Request Received — ${escapeHtml(payload.requestRef)}</h2>
      <p style="font-family:sans-serif;font-size:14px;color:#c9bfaf;line-height:1.6;">Dear ${escapeHtml(payload.customerName)}, we have received your bespoke request for <strong>${escapeHtml(payload.garment)}</strong> (${escapeHtml(payload.fabric)}). We will review your details and reply with an individual Euro quote.</p>
      <p style="font-family:sans-serif;font-size:13px;color:#c9bfaf;border-top:1px solid #3f342f;padding-top:14px;margin-top:18px;">Questions? Write to ${escapeHtml(getOwnerNotificationEmail())} or message us on WhatsApp at +92 3336 343580.</p>
    </div>`;

  return { ownerText, ownerHtml, customerText, customerHtml };
}

function recordDelivery(rec: EmailDeliveryRecord): void {
  if (deliveryLog.size >= MAX_TRACKED_RECORDS && !deliveryLog.has(rec.ref)) {
    const oldestKey = deliveryLog.keys().next().value;
    if (oldestKey) deliveryLog.delete(oldestKey);
  }
  deliveryLog.set(rec.ref, rec);
}

function clearRetryTimer(ref: string): void {
  const existing = retryTimers.get(ref);
  if (existing) {
    clearTimeout(existing);
    retryTimers.delete(ref);
  }
}

export function getAllDeliveryStatuses(): EmailDeliveryRecord[] {
  return Array.from(deliveryLog.values()).sort((a, b) =>
    b.lastAttemptAt.localeCompare(a.lastAttemptAt)
  );
}

export async function dispatchOrderEmails(
  payload: OrderEmailPayload,
  options?: { isRetry?: boolean }
): Promise<EmailDeliveryRecord> {
  const prev = deliveryLog.get(payload.orderRef);
  const attempts = (prev?.emailAttempts ?? 0) + 1;
  const nowIso = new Date().toISOString();
  const providerStatus = getEmailProviderStatus();

  if (!providerStatus.configured) {
    const rec: EmailDeliveryRecord = {
      ref: payload.orderRef,
      kind: 'order',
      emailStatus: 'not_configured',
      emailAttempts: attempts,
      ownerNotified: false,
      customerNotified: false,
      lastError: 'Email provider not configured yet (add RESEND_API_KEY or SMTP settings in server secrets).',
      lastAttemptAt: nowIso,
      nextRetryAt: null,
    };
    recordDelivery(rec);
    return rec;
  }

  const { ownerText, ownerHtml, customerText, customerHtml } = buildOrderEmails(payload);
  let ownerNotified = prev?.ownerNotified ?? false;
  let customerNotified = prev?.customerNotified ?? false;
  const errors: string[] = [];

  if (!ownerNotified) {
    try {
      await sendSingleEmail({
        to: getOwnerNotificationEmail(),
        subject: 'A new order has been placed on your website',
        text: ownerText,
        html: ownerHtml,
        replyTo: payload.customer.email,
      });
      ownerNotified = true;
    } catch (err) {
      errors.push(`Owner alert: ${safeErrorMessage(err)}`);
    }
  }

  if (!customerNotified) {
    try {
      await sendSingleEmail({
        to: payload.customer.email,
        subject: `Stitch Auraa — Order Request ${payload.orderRef}`,
        text: customerText,
        html: customerHtml,
        replyTo: getOwnerNotificationEmail(),
      });
      customerNotified = true;
    } catch (err) {
      errors.push(`Customer confirmation: ${safeErrorMessage(err)}`);
    }
  }

  const allSent = ownerNotified && customerNotified;
  let nextRetryAt: string | null = null;
  clearRetryTimer(payload.orderRef);

  if (!allSent && !options?.isRetry && attempts <= MAX_AUTO_RETRIES) {
    const delayMs = RETRY_DELAYS_MS[Math.min(attempts - 1, RETRY_DELAYS_MS.length - 1)];
    nextRetryAt = new Date(Date.now() + delayMs).toISOString();
    const timer = setTimeout(() => {
      void dispatchOrderEmails(payload, { isRetry: false });
    }, delayMs);
    timer.unref?.();
    retryTimers.set(payload.orderRef, timer);
  }

  const rec: EmailDeliveryRecord = {
    ref: payload.orderRef,
    kind: 'order',
    emailStatus: allSent ? 'sent' : 'failed',
    emailAttempts: attempts,
    ownerNotified,
    customerNotified,
    lastError: errors.join(' | ').slice(0, 380),
    lastAttemptAt: nowIso,
    nextRetryAt,
  };
  recordDelivery(rec);
  return rec;
}

export async function dispatchCustomRequestEmails(
  payload: CustomRequestEmailPayload,
  options?: { isRetry?: boolean }
): Promise<EmailDeliveryRecord> {
  const prev = deliveryLog.get(payload.requestRef);
  const attempts = (prev?.emailAttempts ?? 0) + 1;
  const nowIso = new Date().toISOString();
  const providerStatus = getEmailProviderStatus();

  if (!providerStatus.configured) {
    const rec: EmailDeliveryRecord = {
      ref: payload.requestRef,
      kind: 'custom_request',
      emailStatus: 'not_configured',
      emailAttempts: attempts,
      ownerNotified: false,
      customerNotified: false,
      lastError: 'Email provider not configured yet (add RESEND_API_KEY or SMTP settings in server secrets).',
      lastAttemptAt: nowIso,
      nextRetryAt: null,
    };
    recordDelivery(rec);
    return rec;
  }

  const { ownerText, ownerHtml, customerText, customerHtml } = buildCustomRequestEmails(payload);
  let ownerNotified = prev?.ownerNotified ?? false;
  let customerNotified = prev?.customerNotified ?? false;
  const errors: string[] = [];

  if (!ownerNotified) {
    try {
      await sendSingleEmail({
        to: getOwnerNotificationEmail(),
        subject: 'A new order has been placed on your website',
        text: ownerText,
        html: ownerHtml,
        replyTo: payload.customerEmail,
      });
      ownerNotified = true;
    } catch (err) {
      errors.push(`Owner alert: ${safeErrorMessage(err)}`);
    }
  }

  if (!customerNotified) {
    try {
      await sendSingleEmail({
        to: payload.customerEmail,
        subject: `Stitch Auraa — Custom Design Request ${payload.requestRef}`,
        text: customerText,
        html: customerHtml,
        replyTo: getOwnerNotificationEmail(),
      });
      customerNotified = true;
    } catch (err) {
      errors.push(`Customer confirmation: ${safeErrorMessage(err)}`);
    }
  }

  const allSent = ownerNotified && customerNotified;
  let nextRetryAt: string | null = null;
  clearRetryTimer(payload.requestRef);

  if (!allSent && !options?.isRetry && attempts <= MAX_AUTO_RETRIES) {
    const delayMs = RETRY_DELAYS_MS[Math.min(attempts - 1, RETRY_DELAYS_MS.length - 1)];
    nextRetryAt = new Date(Date.now() + delayMs).toISOString();
    const timer = setTimeout(() => {
      void dispatchCustomRequestEmails(payload, { isRetry: false });
    }, delayMs);
    timer.unref?.();
    retryTimers.set(payload.requestRef, timer);
  }

  const rec: EmailDeliveryRecord = {
    ref: payload.requestRef,
    kind: 'custom_request',
    emailStatus: allSent ? 'sent' : 'failed',
    emailAttempts: attempts,
    ownerNotified,
    customerNotified,
    lastError: errors.join(' | ').slice(0, 380),
    lastAttemptAt: nowIso,
    nextRetryAt,
  };
  recordDelivery(rec);
  return rec;
}

export interface SupportHandoffEmailPayload {
  customerName: string;
  customerEmail: string;
  locale: string;
  question: string;
  transcript: Array<{ role: 'user' | 'assistant'; text: string }>;
}

export async function dispatchSupportHandoffEmail(
  payload: SupportHandoffEmailPayload
): Promise<{
  ok: boolean;
  sent: boolean;
  status: 'sent' | 'not_configured' | 'failed';
  message: string;
}> {
  const providerStatus = getEmailProviderStatus();
  if (!providerStatus.configured) {
    return {
      ok: true,
      sent: false,
      status: 'not_configured',
      message:
        'Automated email delivery is not configured yet on the server. Please email stitchaura31@gmail.com directly or message WhatsApp at +92 3336 343580.',
    };
  }

  const safeName = sanitizeHeader(payload.customerName);
  const safeLocale = sanitizeHeader(payload.locale || 'en');
  const cleanTranscript = (payload.transcript || [])
    .slice(-8)
    .filter((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.text === 'string' && m.text.trim())
    .map((m) => ({
      role: m.role === 'user' ? 'Customer' : 'Support Assistant',
      text: m.text.trim().slice(0, 800),
    }));

  const transcriptText = cleanTranscript
    .map((m) => `${m.role}: ${m.text}`)
    .join('\n');

  const transcriptHtml = cleanTranscript
    .map(
      (m) =>
        `<p style="margin:6px 0;color:${m.role === 'Customer' ? '#f3ede2' : '#c9bfaf'};"><strong>${escapeHtml(m.role)}:</strong> ${escapeHtml(m.text)}</p>`
    )
    .join('');

  const ownerText = [
    'A customer requested direct follow-up from the Stitch Auraa support chat.',
    '',
    `Customer: ${safeName}`,
    `Email: ${payload.customerEmail}`,
    `Site Language: ${safeLocale}`,
    '',
    'Question:',
    payload.question,
    transcriptText ? `\nRecent Chat Context:\n${transcriptText}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const ownerHtml = `
    <div style="font-family:Georgia,serif;background:#2c231f;color:#f3ede2;padding:28px;max-width:620px;margin:0 auto;">
      <p style="font-family:sans-serif;font-size:12px;letter-spacing:0.12em;color:#d2ad5c;margin:0 0 8px;">STITCH AURAA SUPPORT HANDOFF</p>
      <h2 style="color:#f3ede2;margin:0 0 14px;">Direct Inquiry from ${escapeHtml(safeName)}</h2>
      <div style="font-family:sans-serif;font-size:13px;color:#c9bfaf;line-height:1.6;">
        <p style="margin:0;"><strong style="color:#f3ede2;">Name:</strong> ${escapeHtml(safeName)}</p>
        <p style="margin:0;"><strong style="color:#f3ede2;">Email:</strong> ${escapeHtml(payload.customerEmail)}</p>
        <p style="margin:0 0 14px;"><strong style="color:#f3ede2;">Site Language:</strong> ${escapeHtml(safeLocale)}</p>
        <p style="margin:0 0 6px;color:#d2ad5c;"><strong>Customer Question</strong></p>
        <p style="margin:0 0 16px;padding:12px;border:1px solid #3f342f;color:#f3ede2;white-space:pre-wrap;">${escapeHtml(payload.question)}</p>
        ${transcriptHtml ? `<p style="margin:0 0 6px;color:#d2ad5c;"><strong>Recent Chat Context</strong></p><div style="padding:12px;border:1px solid #3f342f;font-size:12px;">${transcriptHtml}</div>` : ''}
      </div>
    </div>`;

  try {
    await sendSingleEmail({
      to: getOwnerNotificationEmail(),
      subject: `Support inquiry from ${safeName} — Stitch Auraa`,
      text: ownerText,
      html: ownerHtml,
      replyTo: payload.customerEmail,
    });
    return {
      ok: true,
      sent: true,
      status: 'sent',
      message: 'Your inquiry has been emailed to Stitch Auraa. We will reply to your email address shortly.',
    };
  } catch (err) {
    console.error('Support handoff email failed:', safeErrorMessage(err));
    return {
      ok: false,
      sent: false,
      status: 'failed',
      message:
        'Could not send the email right now. Please write directly to stitchaura31@gmail.com or message WhatsApp at +92 3336 343580.',
    };
  }
}
