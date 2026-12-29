import fs from 'node:fs';
import path from 'node:path';
import { PRODUCTS as BUNDLED_PRODUCTS } from '../src/data/catalog.ts';

interface FirebaseAppletConfig {
  projectId: string;
  apiKey: string;
  firestoreDatabaseId?: string;
}

export interface VerifiedProductPricing {
  slug: string;
  code?: string;
  name: string;
  priceEur: number | null;
  discountPercent: number;
  inStock: boolean;
  hidden: boolean;
  image: string;
}

export interface RequestedCartItem {
  slug: string;
  quantity: number;
}

export interface VerifiedOrderLineItem {
  slug: string;
  code?: string;
  name: string;
  basePriceEur: number;
  discountPercent: number;
  unitPriceEur: number;
  quantity: number;
  lineTotalEur: number;
  image: string;
}

export function loadFirebaseAppletConfig(): FirebaseAppletConfig {
  const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
  const raw = fs.readFileSync(cfgPath, 'utf8');
  return JSON.parse(raw) as FirebaseAppletConfig;
}

function getFirestoreString(field: Record<string, unknown> | undefined): string | undefined {
  return typeof field?.stringValue === 'string' ? field.stringValue : undefined;
}

function getFirestoreNumber(field: Record<string, unknown> | undefined): number | null {
  if (typeof field?.doubleValue === 'number') return field.doubleValue;
  if (typeof field?.integerValue === 'string') return Number(field.integerValue);
  if (typeof field?.integerValue === 'number') return field.integerValue;
  return null;
}

function getFirestoreBool(field: Record<string, unknown> | undefined): boolean | undefined {
  return typeof field?.booleanValue === 'boolean' ? field.booleanValue : undefined;
}

function getFirestoreFirstImage(field: Record<string, unknown> | undefined): string {
  const arr = field?.arrayValue as { values?: Array<Record<string, unknown>> } | undefined;
  const first = arr?.values?.[0];
  return typeof first?.stringValue === 'string' ? first.stringValue : '';
}

function roundEur(value: number): number {
  return Math.round(value * 100) / 100;
}

async function fetchProductFromFirestore(slug: string): Promise<VerifiedProductPricing | null | 'UNAVAILABLE'> {
  if (!/^[a-z0-9-]{1,80}$/.test(slug)) return null;
  try {
    const cfg = loadFirebaseAppletConfig();
    const dbId = encodeURIComponent(cfg.firestoreDatabaseId || '(default)');
    const projectId = encodeURIComponent(cfg.projectId);
    const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/${dbId}/documents/products/${encodeURIComponent(slug)}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(4500) });
    if (res.status === 404) return null;
    if (res.status === 403) {
      // Hidden product or private rule
      return {
        slug,
        name: slug,
        priceEur: null,
        discountPercent: 0,
        inStock: false,
        hidden: true,
        image: '',
      };
    }
    if (!res.ok) return 'UNAVAILABLE';
    const doc = (await res.json()) as { fields?: Record<string, Record<string, unknown>> };
    const f = doc.fields;
    if (!f) return null;
    return {
      slug: getFirestoreString(f.slug) ?? slug,
      code: getFirestoreString(f.code) || undefined,
      name: getFirestoreString(f.name) ?? slug,
      priceEur: getFirestoreNumber(f.priceEur),
      discountPercent: Math.min(90, Math.max(0, getFirestoreNumber(f.discountPercent) ?? 0)),
      inStock: getFirestoreBool(f.inStock) ?? false,
      hidden: getFirestoreBool(f.hidden) ?? false,
      image: getFirestoreFirstImage(f.images),
    };
  } catch {
    return 'UNAVAILABLE';
  }
}

function lookupBundledProduct(slug: string): VerifiedProductPricing | null {
  const found = BUNDLED_PRODUCTS.find((p) => p.slug === slug);
  if (!found) return null;
  return {
    slug: found.slug,
    code: found.code,
    name: found.name,
    priceEur: found.priceEur,
    discountPercent: Math.min(90, Math.max(0, found.discountPercent ?? 0)),
    inStock: found.inStock,
    hidden: false,
    image: found.images[0] ?? '',
  };
}

/**
 * Recalculates all line items, discounts, and order subtotal strictly on the server.
 * Live Firestore catalog values take precedence over the bundled catalog snapshot.
 */
export async function recalculateOrderOnServer(
  requestedItems: RequestedCartItem[]
): Promise<{ ok: true; items: VerifiedOrderLineItem[]; subtotalEur: number; itemCount: number } | { ok: false; error: string }> {
  if (!Array.isArray(requestedItems) || requestedItems.length === 0 || requestedItems.length > 25) {
    return { ok: false, error: 'Order must contain between 1 and 25 items.' };
  }

  // Merge duplicate slugs while capping per-item quantity
  const merged = new Map<string, number>();
  for (const entry of requestedItems) {
    if (!entry || typeof entry.slug !== 'string' || !/^[a-z0-9-]{1,80}$/.test(entry.slug)) {
      return { ok: false, error: 'One or more product identifiers are invalid.' };
    }
    const qty = Number(entry.quantity);
    if (!Number.isInteger(qty) || qty < 1 || qty > 20) {
      return { ok: false, error: 'Item quantities must be whole numbers between 1 and 20.' };
    }
    const nextQty = (merged.get(entry.slug) ?? 0) + qty;
    if (nextQty > 20) {
      return { ok: false, error: 'Maximum quantity per item is 20.' };
    }
    merged.set(entry.slug, nextQty);
  }

  const verifiedItems: VerifiedOrderLineItem[] = [];
  let subtotalEur = 0;
  let itemCount = 0;

  for (const [slug, quantity] of merged.entries()) {
    const live = await fetchProductFromFirestore(slug);
    const product = live === 'UNAVAILABLE' || live === null ? lookupBundledProduct(slug) : live;
    if (!product) {
      return { ok: false, error: `Product "${slug}" was not found in the catalog.` };
    }
    if (product.hidden) {
      return { ok: false, error: `Product "${product.name}" is no longer available.` };
    }
    if (!product.inStock || product.priceEur === null || product.priceEur < 0) {
      return { ok: false, error: `Product "${product.name}" is currently out of stock.` };
    }

    const basePriceEur = roundEur(product.priceEur);
    const discountPercent = Math.min(90, Math.max(0, Math.round(product.discountPercent * 100) / 100));
    const unitPriceEur =
      discountPercent > 0 ? roundEur(basePriceEur * (1 - discountPercent / 100)) : basePriceEur;
    const lineTotalEur = roundEur(unitPriceEur * quantity);

    verifiedItems.push({
      slug: product.slug,
      ...(product.code ? { code: product.code } : {}),
      name: product.name,
      basePriceEur,
      discountPercent,
      unitPriceEur,
      quantity,
      lineTotalEur,
      image: product.image,
    });

    subtotalEur = roundEur(subtotalEur + lineTotalEur);
    itemCount += quantity;
  }

  return { ok: true, items: verifiedItems, subtotalEur, itemCount };
}

/**
 * Verifies a saved order exists in the PII-free orderStatuses collection
 * before triggering outbound notification emails.
 */
export async function verifyOrderExistsInFirestore(
  orderRef: string,
  expectedSubtotalEur: number
): Promise<boolean> {
  if (!/^SA-[A-Z0-9]{6,10}$/.test(orderRef)) return false;
  try {
    const cfg = loadFirebaseAppletConfig();
    const dbId = encodeURIComponent(cfg.firestoreDatabaseId || '(default)');
    const projectId = encodeURIComponent(cfg.projectId);
    const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/${dbId}/documents/orderStatuses/${encodeURIComponent(orderRef)}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(4500) });
    if (!res.ok) return false;
    const doc = (await res.json()) as { fields?: Record<string, Record<string, unknown>> };
    const storedSubtotal = getFirestoreNumber(doc.fields?.subtotalEur);
    if (storedSubtotal === null) return false;
    return Math.abs(storedSubtotal - expectedSubtotalEur) < 0.05;
  } catch {
    return false;
  }
}
