import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { PRODUCTS as SEED_PRODUCTS, SECTIONS as SEED_SECTIONS } from '../data/catalog';
import type {
  CatalogSection,
  CustomRequestRecord,
  EmailNotificationStatus,
  OrderRecord,
  Product,
  SectionSlug,
} from '../types';
import { db, handleFirestoreError, OperationType } from './firebase';

export interface ReferencePhotoAttachment {
  fileName: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  dataUrl: string;
  sizeBytes: number;
}

export interface HomeContent {
  heroKicker: string;
  heroTitle: string;
  heroLead: string;
  missionTitle: string;
  missionBody: string;
  goalTitle: string;
  goalBody: string;
  aboutTitle: string;
  aboutBody: string;
}

export const DEFAULT_HOME_CONTENT: HomeContent = {
  heroKicker: 'Embroidered Orthodox Church Vestments',
  heroTitle: 'Sacred needlework crafted for the altar',
  heroLead:
    'Stitch Auraa offers embroidered priest, deacon, and bishop vestments, holy shrouds, stoles, altar boy garments, epigonatia, and processional flags. Priced in Euro for parishes and clergy worldwide, with bespoke custom design orders available.',
  missionTitle: 'Our Mission',
  missionBody:
    'To sew and embroider dignified Orthodox church vestments with care, clear liturgical detail, and faithful proportions, delivered directly to parishes, clergy, and families worldwide.',
  goalTitle: 'Our Goal',
  goalBody:
    'To make both catalog garments and bespoke commissions straightforward to request internationally — with honest pricing in Euro, careful measurement guidance, and direct communication throughout tailoring.',
  aboutTitle: 'About Us',
  aboutBody:
    'Stitch Auraa presents handcrafted and machine-embroidered liturgical garments photographed directly from our own catalog. Alongside listed designs, we accept custom orders tailored to specific fabrics, colours, iconography, and clergy measurements.',
};

export interface AdminProduct extends Product {
  hidden: boolean;
  sortOrder: number;
}

export interface AdminSection extends CatalogSection {
  sortOrder: number;
}

export interface AdminOrder extends OrderRecord {
  status: 'Pending Review' | 'Awaiting Bank Transfer' | 'In Production' | 'Shipped' | 'Completed' | 'Cancelled';
}

export interface AdminCustomRequest extends CustomRequestRecord {
  status: 'New' | 'Quoted' | 'In Production' | 'Completed' | 'Closed';
}

// ── Public Storefront Reads (one-time bounded queries) ──

export async function fetchPublicCatalog(): Promise<{
  sections: AdminSection[] | null;
  products: AdminProduct[] | null;
  homeContent: HomeContent | null;
}> {
  let sections: AdminSection[] | null = null;
  let products: AdminProduct[] | null = null;
  let homeContent: HomeContent | null = null;

  try {
    const secSnap = await getDocs(
      query(collection(db, 'sections'), orderBy('sortOrder', 'asc'), limit(50))
    );
    if (!secSnap.empty) {
      sections = secSnap.docs.map((d) => {
        const data = d.data();
        return {
          slug: data.slug as SectionSlug,
          name: String(data.name ?? ''),
          shortName: String(data.shortName ?? ''),
          description: String(data.description ?? ''),
          featuredSlug: String(data.featuredSlug ?? ''),
          sortOrder: Number(data.sortOrder ?? 0),
        };
      });
    }
  } catch (error) {
    console.warn('Could not load live sections, using bundled catalog:', error);
  }

  try {
    const prodSnap = await getDocs(
      query(collection(db, 'products'), where('hidden', '==', false), limit(300))
    );
    if (!prodSnap.empty) {
      products = prodSnap.docs
        .map((d) => mapProductDoc(d.data()))
        .sort((a, b) => a.sortOrder - b.sortOrder);
    }
  } catch (error) {
    console.warn('Could not load live products, using bundled catalog:', error);
  }

  try {
    const homeSnap = await getDoc(doc(db, 'settings', 'home'));
    if (homeSnap.exists()) {
      const data = homeSnap.data();
      homeContent = {
        heroKicker: String(data.heroKicker ?? DEFAULT_HOME_CONTENT.heroKicker),
        heroTitle: String(data.heroTitle ?? DEFAULT_HOME_CONTENT.heroTitle),
        heroLead: String(data.heroLead ?? DEFAULT_HOME_CONTENT.heroLead),
        missionTitle: String(data.missionTitle ?? DEFAULT_HOME_CONTENT.missionTitle),
        missionBody: String(data.missionBody ?? DEFAULT_HOME_CONTENT.missionBody),
        goalTitle: String(data.goalTitle ?? DEFAULT_HOME_CONTENT.goalTitle),
        goalBody: String(data.goalBody ?? DEFAULT_HOME_CONTENT.goalBody),
        aboutTitle: String(data.aboutTitle ?? DEFAULT_HOME_CONTENT.aboutTitle),
        aboutBody: String(data.aboutBody ?? DEFAULT_HOME_CONTENT.aboutBody),
      };
    }
  } catch (error) {
    console.warn('Could not load live home content, using defaults:', error);
  }

  return { sections, products, homeContent };
}

function mapProductDoc(data: Record<string, unknown>): AdminProduct {
  return {
    slug: String(data.slug ?? ''),
    code: typeof data.code === 'string' && data.code.length > 0 ? data.code : undefined,
    name: String(data.name ?? ''),
    section: String(data.section ?? 'priest-vestments') as SectionSlug,
    priceEur: typeof data.priceEur === 'number' ? data.priceEur : null,
    discountPercent: typeof data.discountPercent === 'number' ? data.discountPercent : undefined,
    inStock: Boolean(data.inStock),
    hidden: Boolean(data.hidden),
    dimensions: typeof data.dimensions === 'string' && data.dimensions.length > 0 ? data.dimensions : undefined,
    catalogPage: typeof data.catalogPage === 'number' ? data.catalogPage : 0,
    note: String(data.note ?? ''),
    images: Array.isArray(data.images) ? data.images.map(String) : [],
    sortOrder: typeof data.sortOrder === 'number' ? data.sortOrder : 0,
  };
}

// ── Public Order & Custom Request Submission ──

export async function createOrderInDb(order: OrderRecord): Promise<void> {
  const path = `orders/${order.orderRef}`;
  const itemCount = order.items.reduce((sum, i) => sum + i.quantity, 0);
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'orders', order.orderRef), {
      orderRef: order.orderRef,
      status: 'Pending Review',
      paymentMethod: 'Bank Transfer / Order Request',
      paymentProvider: 'bank_transfer',
      paymentStatus: 'awaiting_confirmation',
      items: order.items,
      subtotalEur: order.subtotalEur,
      customer: {
        fullName: order.customer.fullName.slice(0, 120),
        email: order.customer.email.slice(0, 160),
        phone: order.customer.phone.slice(0, 40),
        country: order.customer.country.slice(0, 80),
        city: order.customer.city.slice(0, 80),
        postalCode: order.customer.postalCode.slice(0, 30),
        address: order.customer.address.slice(0, 240),
        notes: order.customer.notes.slice(0, 1000),
      },
      emailStatus: 'pending',
      emailAttempts: 0,
      ownerNotified: false,
      customerNotified: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'orderStatuses', order.orderRef), {
      orderRef: order.orderRef,
      status: 'Pending Review',
      subtotalEur: order.subtotalEur,
      itemCount: Math.max(1, Math.min(100, itemCount)),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function lookupOrderStatus(orderRef: string): Promise<{
  orderRef: string;
  status: string;
  subtotalEur: number;
  itemCount: number;
} | null> {
  const normalized = orderRef.trim().toUpperCase();
  if (!/^SA-[A-Z0-9]{6,10}$/.test(normalized)) return null;
  const path = `orderStatuses/${normalized}`;
  try {
    const snap = await getDoc(doc(db, 'orderStatuses', normalized));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      orderRef: String(d.orderRef),
      status: String(d.status),
      subtotalEur: Number(d.subtotalEur ?? 0),
      itemCount: Number(d.itemCount ?? 1),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createCustomRequestInDb(
  req: CustomRequestRecord,
  attachment?: ReferencePhotoAttachment | null
): Promise<void> {
  const path = `customRequests/${req.requestRef}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'customRequests', req.requestRef), {
      requestRef: req.requestRef,
      status: 'New',
      garment: req.garment.slice(0, 100),
      ...(req.referenceProductCode ? { referenceProductCode: req.referenceProductCode.slice(0, 40) } : {}),
      fabric: req.fabric.slice(0, 80),
      primaryColor: req.primaryColor.slice(0, 80),
      embroideryColor: req.embroideryColor.slice(0, 80),
      measurements: {
        heightCm: req.measurements.heightCm.slice(0, 20),
        chestCm: req.measurements.chestCm.slice(0, 20),
        shouldersCm: req.measurements.shouldersCm.slice(0, 20),
        sleeveCm: req.measurements.sleeveCm.slice(0, 20),
        lengthCm: req.measurements.lengthCm.slice(0, 20),
        collarCm: req.measurements.collarCm.slice(0, 20),
      },
      embroideryNotes: req.embroideryNotes.slice(0, 2000),
      customerName: req.customerName.slice(0, 120),
      customerEmail: req.customerEmail.slice(0, 160),
      customerPhone: req.customerPhone.slice(0, 40),
      customerCountry: req.customerCountry.slice(0, 80),
      ...(req.referenceFileName ? { referenceFileName: req.referenceFileName.slice(0, 200) } : {}),
      hasReferencePhoto: Boolean(attachment),
      emailStatus: 'pending',
      emailAttempts: 0,
      ownerNotified: false,
      customerNotified: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    if (attachment) {
      batch.set(doc(db, 'customRequests', req.requestRef, 'attachments', 'reference'), {
        fileName: attachment.fileName.slice(0, 200),
        mimeType: attachment.mimeType,
        dataUrl: attachment.dataUrl,
        sizeBytes: attachment.sizeBytes,
        createdAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// ── Owner Admin Reads & Mutations (protected by Firestore Rules isOwnerAdmin()) ──

export async function adminLoadAllData(): Promise<{
  sections: AdminSection[];
  products: AdminProduct[];
  orders: AdminOrder[];
  customRequests: AdminCustomRequest[];
  homeContent: HomeContent;
}> {
  try {
    const [secSnap, prodSnap, orderSnap, reqSnap, homeSnap] = await Promise.all([
      getDocs(query(collection(db, 'sections'), orderBy('sortOrder', 'asc'), limit(100))),
      getDocs(query(collection(db, 'products'), limit(400))),
      getDocs(query(collection(db, 'orders'), limit(200))),
      getDocs(query(collection(db, 'customRequests'), limit(200))),
      getDoc(doc(db, 'settings', 'home')),
    ]);

    const sections: AdminSection[] = secSnap.docs.map((d) => {
      const data = d.data();
      return {
        slug: data.slug as SectionSlug,
        name: String(data.name ?? ''),
        shortName: String(data.shortName ?? ''),
        description: String(data.description ?? ''),
        featuredSlug: String(data.featuredSlug ?? ''),
        sortOrder: Number(data.sortOrder ?? 0),
      };
    });

    const products: AdminProduct[] = prodSnap.docs
      .map((d) => mapProductDoc(d.data()))
      .sort((a, b) => a.sortOrder - b.sortOrder);

    const orders: AdminOrder[] = orderSnap.docs
      .map((d) => {
        const data = d.data();
        return {
          orderRef: String(data.orderRef ?? d.id),
          createdAt: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : '',
          status: (data.status ?? 'Pending Review') as AdminOrder['status'],
          paymentMethod: 'Bank Transfer / Order Request' as const,
          paymentProvider: 'bank_transfer' as const,
          paymentStatus: (data.paymentStatus ?? 'awaiting_confirmation') as AdminOrder['paymentStatus'],
          items: Array.isArray(data.items) ? data.items : [],
          subtotalEur: Number(data.subtotalEur ?? 0),
          customer: data.customer,
          emailStatus: (data.emailStatus ?? 'pending') as EmailNotificationStatus,
          emailAttempts: Number(data.emailAttempts ?? 0),
          emailLastError: typeof data.emailLastError === 'string' ? data.emailLastError : '',
          ownerNotified: Boolean(data.ownerNotified),
          customerNotified: Boolean(data.customerNotified),
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    const customRequests: AdminCustomRequest[] = reqSnap.docs
      .map((d) => {
        const data = d.data();
        return {
          requestRef: String(data.requestRef ?? d.id),
          createdAt: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : '',
          status: (data.status ?? 'New') as AdminCustomRequest['status'],
          garment: String(data.garment ?? ''),
          referenceProductCode: data.referenceProductCode ? String(data.referenceProductCode) : undefined,
          fabric: String(data.fabric ?? ''),
          primaryColor: String(data.primaryColor ?? ''),
          embroideryColor: String(data.embroideryColor ?? ''),
          measurements: data.measurements ?? {
            heightCm: '', chestCm: '', shouldersCm: '', sleeveCm: '', lengthCm: '', collarCm: '',
          },
          embroideryNotes: String(data.embroideryNotes ?? ''),
          customerName: String(data.customerName ?? ''),
          customerEmail: String(data.customerEmail ?? ''),
          customerPhone: String(data.customerPhone ?? ''),
          customerCountry: String(data.customerCountry ?? ''),
          referenceFileName: data.referenceFileName ? String(data.referenceFileName) : undefined,
          hasReferencePhoto: Boolean(data.hasReferencePhoto),
          emailStatus: (data.emailStatus ?? 'pending') as EmailNotificationStatus,
          emailAttempts: Number(data.emailAttempts ?? 0),
          emailLastError: typeof data.emailLastError === 'string' ? data.emailLastError : '',
          ownerNotified: Boolean(data.ownerNotified),
          customerNotified: Boolean(data.customerNotified),
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    const homeContent: HomeContent = homeSnap.exists()
      ? {
          heroKicker: String(homeSnap.data().heroKicker ?? DEFAULT_HOME_CONTENT.heroKicker),
          heroTitle: String(homeSnap.data().heroTitle ?? DEFAULT_HOME_CONTENT.heroTitle),
          heroLead: String(homeSnap.data().heroLead ?? DEFAULT_HOME_CONTENT.heroLead),
          missionTitle: String(homeSnap.data().missionTitle ?? DEFAULT_HOME_CONTENT.missionTitle),
          missionBody: String(homeSnap.data().missionBody ?? DEFAULT_HOME_CONTENT.missionBody),
          goalTitle: String(homeSnap.data().goalTitle ?? DEFAULT_HOME_CONTENT.goalTitle),
          goalBody: String(homeSnap.data().goalBody ?? DEFAULT_HOME_CONTENT.goalBody),
          aboutTitle: String(homeSnap.data().aboutTitle ?? DEFAULT_HOME_CONTENT.aboutTitle),
          aboutBody: String(homeSnap.data().aboutBody ?? DEFAULT_HOME_CONTENT.aboutBody),
        }
      : { ...DEFAULT_HOME_CONTENT };

    return { sections, products, orders, customRequests, homeContent };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'admin-load');
  }
}

export async function adminSeedCatalogOnce(): Promise<void> {
  try {
    // 1. Seed 8 sections + home copy
    const secBatch = writeBatch(db);
    SEED_SECTIONS.forEach((sec, index) => {
      secBatch.set(doc(db, 'sections', sec.slug), {
        slug: sec.slug,
        name: sec.name,
        shortName: sec.shortName,
        description: sec.description,
        featuredSlug: sec.featuredSlug,
        sortOrder: index + 1,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    secBatch.set(doc(db, 'settings', 'home'), {
      ...DEFAULT_HOME_CONTENT,
      updatedAt: serverTimestamp(),
    });
    await secBatch.commit();

    // 2. Seed products in batches of 40
    for (let i = 0; i < SEED_PRODUCTS.length; i += 40) {
      const chunk = SEED_PRODUCTS.slice(i, i + 40);
      const batch = writeBatch(db);
      chunk.forEach((p, idx) => {
        batch.set(doc(db, 'products', p.slug), {
          slug: p.slug,
          ...(p.code ? { code: p.code } : {}),
          name: p.name,
          section: p.section,
          priceEur: p.priceEur,
          discountPercent: 0,
          inStock: p.inStock,
          hidden: false,
          ...(p.dimensions ? { dimensions: p.dimensions } : {}),
          catalogPage: p.catalogPage,
          note: p.note,
          images: p.images.slice(0, 10),
          sortOrder: i + idx + 1,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'seed-catalog');
  }
}

export async function adminSaveProduct(product: AdminProduct, isNew: boolean): Promise<void> {
  const path = `products/${product.slug}`;
  try {
    const cleanPayload = {
      name: product.name.trim().slice(0, 140),
      section: product.section,
      code: product.code?.trim() ? product.code.trim().slice(0, 40) : null,
      priceEur: product.priceEur === null ? null : Math.max(0, Number(product.priceEur)),
      discountPercent: Math.min(90, Math.max(0, Number(product.discountPercent ?? 0))),
      inStock: Boolean(product.inStock),
      hidden: Boolean(product.hidden),
      dimensions: product.dimensions?.trim() ? product.dimensions.trim().slice(0, 120) : null,
      catalogPage: Number(product.catalogPage || 0),
      note: product.note.trim().slice(0, 600),
      images: product.images.slice(0, 10).map((s) => s.trim()).filter(Boolean),
      sortOrder: Number(product.sortOrder || 0),
      updatedAt: serverTimestamp(),
    };
    if (isNew) {
      await setDoc(doc(db, 'products', product.slug), {
        slug: product.slug,
        ...cleanPayload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'products', product.slug), cleanPayload);
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function adminDeleteProduct(slug: string): Promise<void> {
  const path = `products/${slug}`;
  try {
    await deleteDoc(doc(db, 'products', slug));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function adminSaveSection(section: AdminSection, isNew: boolean): Promise<void> {
  const path = `sections/${section.slug}`;
  try {
    if (isNew) {
      await setDoc(doc(db, 'sections', section.slug), {
        slug: section.slug,
        name: section.name.trim().slice(0, 80),
        shortName: section.shortName.trim().slice(0, 40),
        description: section.description.trim().slice(0, 400),
        featuredSlug: section.featuredSlug.trim().slice(0, 80),
        sortOrder: Number(section.sortOrder || 0),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'sections', section.slug), {
        name: section.name.trim().slice(0, 80),
        shortName: section.shortName.trim().slice(0, 40),
        description: section.description.trim().slice(0, 400),
        featuredSlug: section.featuredSlug.trim().slice(0, 80),
        sortOrder: Number(section.sortOrder || 0),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function adminUpdateOrderStatus(
  orderRef: string,
  status: AdminOrder['status']
): Promise<void> {
  const path = `orders/${orderRef}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'orders', orderRef), {
      status,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'orderStatuses', orderRef), {
      status,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminUpdateCustomRequestStatus(
  requestRef: string,
  status: AdminCustomRequest['status']
): Promise<void> {
  const path = `customRequests/${requestRef}`;
  try {
    await updateDoc(doc(db, 'customRequests', requestRef), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminGetCustomRequestAttachment(
  requestRef: string
): Promise<ReferencePhotoAttachment | null> {
  const path = `customRequests/${requestRef}/attachments/reference`;
  try {
    const snap = await getDoc(doc(db, 'customRequests', requestRef, 'attachments', 'reference'));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      fileName: String(d.fileName ?? 'reference'),
      mimeType: (d.mimeType ?? 'image/jpeg') as ReferencePhotoAttachment['mimeType'],
      dataUrl: String(d.dataUrl ?? ''),
      sizeBytes: Number(d.sizeBytes ?? 0),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function adminUpdateOrderEmailStatus(
  orderRef: string,
  update: {
    emailStatus: EmailNotificationStatus;
    emailAttempts: number;
    ownerNotified: boolean;
    customerNotified: boolean;
    lastError: string;
  }
): Promise<void> {
  const path = `orders/${orderRef}`;
  try {
    await updateDoc(doc(db, 'orders', orderRef), {
      emailStatus: update.emailStatus,
      emailAttempts: Math.min(100, Math.max(0, Math.round(update.emailAttempts))),
      ownerNotified: Boolean(update.ownerNotified),
      customerNotified: Boolean(update.customerNotified),
      emailLastError: update.lastError.slice(0, 380),
      emailLastAttemptAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminUpdateCustomRequestEmailStatus(
  requestRef: string,
  update: {
    emailStatus: EmailNotificationStatus;
    emailAttempts: number;
    ownerNotified: boolean;
    customerNotified: boolean;
    lastError: string;
  }
): Promise<void> {
  const path = `customRequests/${requestRef}`;
  try {
    await updateDoc(doc(db, 'customRequests', requestRef), {
      emailStatus: update.emailStatus,
      emailAttempts: Math.min(100, Math.max(0, Math.round(update.emailAttempts))),
      ownerNotified: Boolean(update.ownerNotified),
      customerNotified: Boolean(update.customerNotified),
      emailLastError: update.lastError.slice(0, 380),
      emailLastAttemptAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminSaveHomeContent(content: HomeContent): Promise<void> {
  const path = 'settings/home';
  try {
    await setDoc(doc(db, 'settings', 'home'), {
      heroKicker: content.heroKicker.trim().slice(0, 120),
      heroTitle: content.heroTitle.trim().slice(0, 160),
      heroLead: content.heroLead.trim().slice(0, 600),
      missionTitle: content.missionTitle.trim().slice(0, 80),
      missionBody: content.missionBody.trim().slice(0, 700),
      goalTitle: content.goalTitle.trim().slice(0, 80),
      goalBody: content.goalBody.trim().slice(0, 700),
      aboutTitle: content.aboutTitle.trim().slice(0, 80),
      aboutBody: content.aboutBody.trim().slice(0, 700),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
