export type SectionSlug = string;

export interface CatalogSection {
  slug: SectionSlug;
  name: string;
  shortName: string;
  description: string;
  featuredSlug: string;
}

export interface Product {
  slug: string;
  /** Printed catalog code when present in the PDF (undefined for uncoded shrouds). */
  code?: string;
  name: string;
  section: SectionSlug;
  /** Price in EUR, or null when marked OUT OF STOCK with no price printed in catalog. */
  priceEur: number | null;
  discountPercent?: number;
  inStock: boolean;
  /** Printed dimensions from catalog when provided (e.g., Holy Shrouds). */
  dimensions?: string;
  /** Catalog page reference for owner cross-check. */
  catalogPage: number;
  /** Brief factual visual note matching the actual photograph. */
  note: string;
  images: string[];
  hidden?: boolean;
  sortOrder?: number;
}

export interface CartItem {
  slug: string;
  quantity: number;
}

export type EmailNotificationStatus = 'pending' | 'sent' | 'failed' | 'not_configured';

export interface OrderRecord {
  orderRef: string;
  createdAt: string;
  status: 'Pending Review' | 'Awaiting Bank Transfer' | 'In Production' | 'Shipped' | 'Completed' | 'Cancelled';
  paymentMethod: 'Bank Transfer / Order Request';
  paymentProvider?: 'bank_transfer';
  paymentStatus?: 'awaiting_confirmation' | 'instructions_sent' | 'paid' | 'refunded' | 'cancelled';
  paymentReference?: string;
  items: {
    slug: string;
    code?: string;
    name: string;
    unitPriceEur: number;
    quantity: number;
    lineTotalEur: number;
    image: string;
  }[];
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
  emailStatus?: EmailNotificationStatus;
  emailAttempts?: number;
  emailLastError?: string;
  ownerNotified?: boolean;
  customerNotified?: boolean;
}

export interface CustomRequestRecord {
  requestRef: string;
  createdAt: string;
  status?: 'New' | 'Quoted' | 'In Production' | 'Completed' | 'Closed';
  garment: string;
  referenceProductCode?: string;
  fabric: string;
  primaryColor: string;
  embroideryColor: string;
  measurements: {
    heightCm: string;
    chestCm: string;
    shouldersCm: string;
    sleeveCm: string;
    lengthCm: string;
    collarCm: string;
  };
  embroideryNotes: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  customerCountry: string;
  referenceFileName?: string;
  hasReferencePhoto?: boolean;
  emailStatus?: EmailNotificationStatus;
  emailAttempts?: number;
  emailLastError?: string;
  ownerNotified?: boolean;
  customerNotified?: boolean;
}

export type PageRoute =
  | { name: 'home' }
  | { name: 'products'; section?: SectionSlug; search?: string }
  | { name: 'product'; slug: string }
  | { name: 'custom-design'; refSlug?: string }
  | { name: 'cart' }
  | { name: 'checkout' }
  | { name: 'order-confirmation'; orderRef: string }
  | { name: 'order-tracking'; orderRef?: string }
  | { name: 'contact' }
  | { name: 'size-guide' }
  | { name: 'shipping' }
  | { name: 'returns' }
  | { name: 'privacy' }
  | { name: 'terms' }
  | { name: 'studio-owner' };
