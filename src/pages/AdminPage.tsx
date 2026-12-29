import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Database,
  Download,
  Eye,
  EyeOff,
  Image as ImageIcon,
  LogOut,
  Mail,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { formatEur } from '../data/catalog';
import { auth, googleProvider, OWNER_ADMIN_EMAIL } from '../lib/firebase';
import {
  adminDeleteProduct,
  adminGetCustomRequestAttachment,
  adminLoadAllData,
  adminSaveHomeContent,
  adminSaveProduct,
  adminSaveSection,
  adminSeedCatalogOnce,
  adminUpdateCustomRequestEmailStatus,
  adminUpdateCustomRequestStatus,
  adminUpdateOrderEmailStatus,
  adminUpdateOrderStatus,
  DEFAULT_HOME_CONTENT,
  type AdminCustomRequest,
  type AdminOrder,
  type AdminProduct,
  type AdminSection,
  type HomeContent,
  type ReferencePhotoAttachment,
} from '../lib/storefrontDb';
import type { EmailNotificationStatus, PageRoute } from '../types';

interface AdminPageProps {
  onNavigate: (route: PageRoute) => void;
  onCatalogUpdated: () => Promise<void>;
}

type AdminTab = 'products' | 'sections' | 'orders' | 'custom' | 'home' | 'backup';

const ORDER_STATUSES: AdminOrder['status'][] = [
  'Pending Review',
  'Awaiting Bank Transfer',
  'In Production',
  'Shipped',
  'Completed',
  'Cancelled',
];

const REQUEST_STATUSES: AdminCustomRequest['status'][] = [
  'New',
  'Quoted',
  'In Production',
  'Completed',
  'Closed',
];

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
}

export function AdminPage({ onNavigate, onCatalogUpdated }: AdminPageProps) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authError, setAuthError] = useState('');
  const [signingIn, setSigningIn] = useState(false);

  const [tab, setTab] = useState<AdminTab>('products');
  const [loading, setLoading] = useState(false);
  const [banner, setBanner] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const [sections, setSections] = useState<AdminSection[]>([]);
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [customRequests, setCustomRequests] = useState<AdminCustomRequest[]>([]);
  const [homeContent, setHomeContent] = useState<HomeContent>({ ...DEFAULT_HOME_CONTENT });

  // Product editor state
  const [prodSearch, setProdSearch] = useState('');
  const [editingProduct, setEditingProduct] = useState<AdminProduct | null>(null);
  const [editingIsNew, setEditingIsNew] = useState(false);
  const [newImageUrl, setNewImageUrl] = useState('');
  const [deleteConfirmSlug, setDeleteConfirmSlug] = useState<string | null>(null);

  // Section editor state
  const [editingSection, setEditingSection] = useState<AdminSection | null>(null);
  const [sectionIsNew, setSectionIsNew] = useState(false);

  // One-click seed lock
  const [seeding, setSeeding] = useState(false);

  // Email delivery status & retry controls
  const [emailProvider, setEmailProvider] = useState<{ configured: boolean; provider: string } | null>(null);
  const [securityStatus, setSecurityStatus] = useState<{
    email: { configured: boolean; provider: string };
    supportAiConfigured: boolean;
    turnstileConfigured: boolean;
    appUrlConfigured: boolean;
  } | null>(null);
  const [retryingRef, setRetryingRef] = useState<string | null>(null);

  // Private reference photo preview
  const [photoLoadingRef, setPhotoLoadingRef] = useState<string | null>(null);
  const [viewingPhoto, setViewingPhoto] = useState<{ ref: string; attachment: ReferencePhotoAttachment } | null>(null);

  const isAuthorizedOwner = Boolean(
    user &&
      user.emailVerified &&
      user.email?.toLowerCase() === OWNER_ADMIN_EMAIL.toLowerCase()
  );

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (next) => {
      setUser(next);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const loadData = useCallback(async () => {
    if (!isAuthorizedOwner) return;
    setLoading(true);
    setBanner(null);
    try {
      const data = await adminLoadAllData();
      setSections(data.sections);
      setProducts(data.products);
      setOrders(data.orders);
      setCustomRequests(data.customRequests);
      setHomeContent(data.homeContent);

      // Fetch live server email provider & security readiness using verified Firebase ID token
      try {
        const token = await auth.currentUser?.getIdToken();
        if (token) {
          const [statusRes, secRes] = await Promise.all([
            fetch('/api/admin/email-status', {
              headers: { Authorization: `Bearer ${token}` },
            }),
            fetch('/api/admin/security-status', {
              headers: { Authorization: `Bearer ${token}` },
            }),
          ]);
          if (statusRes.ok) {
            const statusData = (await statusRes.json()) as {
              provider?: { configured: boolean; provider: string };
            };
            if (statusData.provider) setEmailProvider(statusData.provider);
          }
          if (secRes.ok) {
            const secData = (await secRes.json()) as {
              email: { configured: boolean; provider: string };
              supportAiConfigured: boolean;
              turnstileConfigured: boolean;
              appUrlConfigured: boolean;
            };
            setSecurityStatus(secData);
          }
        }
      } catch {
        // Non-fatal if health check is temporarily unreachable
      }
    } catch {
      setBanner({
        kind: 'err',
        text: 'Could not load database records. Confirm your account is verified and database rules are deployed.',
      });
    } finally {
      setLoading(false);
    }
  }, [isAuthorizedOwner]);

  useEffect(() => {
    if (isAuthorizedOwner) {
      void loadData();
    }
  }, [isAuthorizedOwner, loadData]);

  const handleGoogleSignIn = async () => {
    setAuthError('');
    setSigningIn(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      if (
        !result.user.emailVerified ||
        result.user.email?.toLowerCase() !== OWNER_ADMIN_EMAIL.toLowerCase()
      ) {
        await signOut(auth);
        setAuthError('Access denied. This console is restricted strictly to the store owner account.');
      }
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Sign-in failed.';
      setAuthError(msg.includes('popup-closed') ? 'Sign-in window closed.' : 'Unable to sign in. Please try again.');
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setSections([]);
    setProducts([]);
    setOrders([]);
    setCustomRequests([]);
  };

  const handleSeedCatalog = async () => {
    setSeeding(true);
    setBanner(null);
    try {
      await adminSeedCatalogOnce();
      await loadData();
      await onCatalogUpdated();
      setBanner({ kind: 'ok', text: 'Catalog sections, products, and home copy imported into the database.' });
    } catch {
      setBanner({ kind: 'err', text: 'Import failed. Please check permissions and try again.' });
    } finally {
      setSeeding(false);
    }
  };

  const filteredProducts = useMemo(() => {
    const q = prodSearch.trim().toLowerCase();
    if (!q) return products;
    return products.filter((p) =>
      [p.name, p.code ?? '', p.slug, p.section].join(' ').toLowerCase().includes(q)
    );
  }, [products, prodSearch]);

  const startNewProduct = () => {
    setEditingIsNew(true);
    setNewImageUrl('');
    setEditingProduct({
      slug: '',
      code: '',
      name: '',
      section: sections[0]?.slug ?? 'priest-vestments',
      priceEur: 0,
      discountPercent: 0,
      inStock: true,
      hidden: false,
      dimensions: '',
      catalogPage: 0,
      note: '',
      images: [],
      sortOrder: products.length + 1,
    });
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    const finalSlug = editingIsNew ? slugify(editingProduct.slug || editingProduct.code || editingProduct.name) : editingProduct.slug;
    if (!finalSlug || !editingProduct.name.trim()) {
      setBanner({ kind: 'err', text: 'Product name and a valid slug (letters, numbers, hyphens) are required.' });
      return;
    }
    try {
      await adminSaveProduct({ ...editingProduct, slug: finalSlug }, editingIsNew);
      setEditingProduct(null);
      await loadData();
      await onCatalogUpdated();
      setBanner({ kind: 'ok', text: editingIsNew ? 'Product added.' : 'Product updated.' });
    } catch {
      setBanner({ kind: 'err', text: 'Could not save product. Check all field values.' });
    }
  };

  const handleToggleHidden = async (p: AdminProduct) => {
    try {
      await adminSaveProduct({ ...p, hidden: !p.hidden }, false);
      await loadData();
      await onCatalogUpdated();
      setBanner({ kind: 'ok', text: p.hidden ? `${p.name} is now visible.` : `${p.name} is now hidden from customers.` });
    } catch {
      setBanner({ kind: 'err', text: 'Could not update visibility.' });
    }
  };

  const handleDeleteProduct = async (slug: string) => {
    try {
      await adminDeleteProduct(slug);
      setDeleteConfirmSlug(null);
      await loadData();
      await onCatalogUpdated();
      setBanner({ kind: 'ok', text: 'Product deleted.' });
    } catch {
      setBanner({ kind: 'err', text: 'Could not delete product.' });
    }
  };

  const moveImage = (idx: number, dir: -1 | 1) => {
    if (!editingProduct) return;
    const next = [...editingProduct.images];
    const target = idx + dir;
    if (target < 0 || target >= next.length) return;
    [next[idx], next[target]] = [next[target], next[idx]];
    setEditingProduct({ ...editingProduct, images: next });
  };

  const handleSaveSection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSection) return;
    const finalSlug = sectionIsNew ? slugify(editingSection.slug || editingSection.name) : editingSection.slug;
    if (!finalSlug || !editingSection.name.trim()) {
      setBanner({ kind: 'err', text: 'Section name and slug are required.' });
      return;
    }
    try {
      await adminSaveSection(
        {
          ...editingSection,
          slug: finalSlug,
          shortName: editingSection.shortName.trim() || editingSection.name.trim().slice(0, 24),
        },
        sectionIsNew
      );
      setEditingSection(null);
      await loadData();
      await onCatalogUpdated();
      setBanner({ kind: 'ok', text: sectionIsNew ? 'Section created.' : 'Section updated.' });
    } catch {
      setBanner({ kind: 'err', text: 'Could not save section.' });
    }
  };

  const handleOrderStatusChange = async (orderRef: string, status: AdminOrder['status']) => {
    try {
      await adminUpdateOrderStatus(orderRef, status);
      setOrders((prev) => prev.map((o) => (o.orderRef === orderRef ? { ...o, status } : o)));
      setBanner({ kind: 'ok', text: `Order ${orderRef} updated to ${status}.` });
    } catch {
      setBanner({ kind: 'err', text: 'Could not update order status.' });
    }
  };

  const handleRequestStatusChange = async (requestRef: string, status: AdminCustomRequest['status']) => {
    try {
      await adminUpdateCustomRequestStatus(requestRef, status);
      setCustomRequests((prev) => prev.map((r) => (r.requestRef === requestRef ? { ...r, status } : r)));
      setBanner({ kind: 'ok', text: `Request ${requestRef} updated to ${status}.` });
    } catch {
      setBanner({ kind: 'err', text: 'Could not update request status.' });
    }
  };

  const handleRetryOrderEmail = async (order: AdminOrder) => {
    setRetryingRef(order.orderRef);
    setBanner(null);
    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) throw new Error('Missing session token.');
      const res = await fetch('/api/admin/retry-email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          kind: 'order',
          order: {
            orderRef: order.orderRef,
            items: order.items,
            subtotalEur: order.subtotalEur,
            customer: order.customer,
          },
        }),
      });
      const result = (await res.json()) as {
        emailStatus?: EmailNotificationStatus;
        emailAttempts?: number;
        ownerNotified?: boolean;
        customerNotified?: boolean;
        lastError?: string;
        error?: string;
      };
      if (!res.ok) {
        setBanner({ kind: 'err', text: result.error || 'Could not retry order email.' });
        return;
      }
      const nextStatus = result.emailStatus ?? 'failed';
      const nextAttempts = Math.max((order.emailAttempts ?? 0) + 1, Number(result.emailAttempts ?? 1));
      await adminUpdateOrderEmailStatus(order.orderRef, {
        emailStatus: nextStatus,
        emailAttempts: nextAttempts,
        ownerNotified: Boolean(result.ownerNotified),
        customerNotified: Boolean(result.customerNotified),
        lastError: result.lastError ?? '',
      });
      setOrders((prev) =>
        prev.map((o) =>
          o.orderRef === order.orderRef
            ? {
                ...o,
                emailStatus: nextStatus,
                emailAttempts: nextAttempts,
                ownerNotified: Boolean(result.ownerNotified),
                customerNotified: Boolean(result.customerNotified),
                emailLastError: result.lastError ?? '',
              }
            : o
        )
      );
      setBanner({
        kind: nextStatus === 'sent' ? 'ok' : 'err',
        text:
          nextStatus === 'sent'
            ? `Order ${order.orderRef} emails sent to you and the customer.`
            : result.lastError || `Order ${order.orderRef} email could not be sent yet.`,
      });
    } catch {
      setBanner({ kind: 'err', text: `Failed to retry email for ${order.orderRef}.` });
    } finally {
      setRetryingRef(null);
    }
  };

  const handleRetryCustomEmail = async (req: AdminCustomRequest) => {
    setRetryingRef(req.requestRef);
    setBanner(null);
    try {
      const token = await auth.currentUser?.getIdToken();
      if (!token) throw new Error('Missing session token.');
      const res = await fetch('/api/admin/retry-email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          kind: 'custom_request',
          customRequest: {
            requestRef: req.requestRef,
            garment: req.garment,
            referenceProductCode: req.referenceProductCode,
            fabric: req.fabric,
            primaryColor: req.primaryColor,
            embroideryColor: req.embroideryColor,
            measurements: req.measurements,
            embroideryNotes: req.embroideryNotes,
            customerName: req.customerName,
            customerEmail: req.customerEmail,
            customerPhone: req.customerPhone,
            customerCountry: req.customerCountry,
            referenceFileName: req.referenceFileName,
            hasReferencePhoto: req.hasReferencePhoto,
          },
        }),
      });
      const result = (await res.json()) as {
        emailStatus?: EmailNotificationStatus;
        emailAttempts?: number;
        ownerNotified?: boolean;
        customerNotified?: boolean;
        lastError?: string;
        error?: string;
      };
      if (!res.ok) {
        setBanner({ kind: 'err', text: result.error || 'Could not retry request email.' });
        return;
      }
      const nextStatus = result.emailStatus ?? 'failed';
      const nextAttempts = Math.max((req.emailAttempts ?? 0) + 1, Number(result.emailAttempts ?? 1));
      await adminUpdateCustomRequestEmailStatus(req.requestRef, {
        emailStatus: nextStatus,
        emailAttempts: nextAttempts,
        ownerNotified: Boolean(result.ownerNotified),
        customerNotified: Boolean(result.customerNotified),
        lastError: result.lastError ?? '',
      });
      setCustomRequests((prev) =>
        prev.map((r) =>
          r.requestRef === req.requestRef
            ? {
                ...r,
                emailStatus: nextStatus,
                emailAttempts: nextAttempts,
                ownerNotified: Boolean(result.ownerNotified),
                customerNotified: Boolean(result.customerNotified),
                emailLastError: result.lastError ?? '',
              }
            : r
        )
      );
      setBanner({
        kind: nextStatus === 'sent' ? 'ok' : 'err',
        text:
          nextStatus === 'sent'
            ? `Custom request ${req.requestRef} emails sent.`
            : result.lastError || `Custom request ${req.requestRef} email could not be sent yet.`,
      });
    } catch {
      setBanner({ kind: 'err', text: `Failed to retry email for ${req.requestRef}.` });
    } finally {
      setRetryingRef(null);
    }
  };

  const handleViewReferencePhoto = async (requestRef: string) => {
    setPhotoLoadingRef(requestRef);
    setBanner(null);
    try {
      const att = await adminGetCustomRequestAttachment(requestRef);
      if (!att) {
        setBanner({ kind: 'err', text: `No attached image found for ${requestRef}.` });
        return;
      }
      setViewingPhoto({ ref: requestRef, attachment: att });
    } catch {
      setBanner({ kind: 'err', text: 'Could not load reference photo.' });
    } finally {
      setPhotoLoadingRef(null);
    }
  };

  const handleSaveHome = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await adminSaveHomeContent(homeContent);
      await onCatalogUpdated();
      setBanner({ kind: 'ok', text: 'Home page text updated live.' });
    } catch {
      setBanner({ kind: 'err', text: 'Could not save home page text.' });
    }
  };

  const handleDownloadBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      store: 'Stitch Auraa',
      sections,
      products,
      homeContent,
      orders,
      customRequests,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `stitch-auraa-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBanner({ kind: 'ok', text: 'Backup file downloaded.' });
  };

  if (!authReady) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center text-sm text-[#C9BFAF]">
        Checking access…
      </div>
    );
  }

  if (!isAuthorizedOwner) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 animate-page-settle">
        <div className="border border-[#D2AD5C]/25 bg-[#2C231F] p-8 space-y-6 text-center">
          <ShieldCheck className="mx-auto h-9 w-9 text-[#D2AD5C]" strokeWidth={1.5} />
          <div>
            <h1 className="font-serif text-3xl font-medium text-[#F3EDE2]">Owner Sign-In</h1>
            <p className="mt-2 text-sm text-[#C9BFAF]">
              Restricted strictly to the Stitch Auraa owner account. Access is verified on the database server.
            </p>
          </div>
          {authError && (
            <p className="border border-[#E8A87C]/40 bg-[#3F342F] px-3 py-2 text-xs text-[#E8A87C]" role="alert">
              {authError}
            </p>
          )}
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={signingIn}
            className="press-effect flex w-full min-h-[46px] items-center justify-center bg-[#D2AD5C] px-5 py-3 text-sm font-semibold text-[#2C231F] hover:bg-[#DFBF75] disabled:opacity-60 cursor-pointer"
          >
            {signingIn ? 'Signing in…' : 'Sign in with Google'}
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ name: 'home' })}
            className="text-xs text-[#C9BFAF] hover:text-[#D2AD5C] cursor-pointer"
          >
            Return to storefront
          </button>
        </div>
      </div>
    );
  }

  const tabs: { id: AdminTab; label: string }[] = [
    { id: 'products', label: `Products (${products.length})` },
    { id: 'sections', label: `Sections (${sections.length})` },
    { id: 'orders', label: `Orders (${orders.length})` },
    { id: 'custom', label: `Custom (${customRequests.length})` },
    { id: 'home', label: 'Home Text' },
    { id: 'backup', label: 'Setup & Backup' },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 animate-page-settle space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-[#D2AD5C]/20 pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs tracking-[0.14em] text-[#D2AD5C]">Owner Console</p>
          <h1 className="mt-1 font-serif text-3xl sm:text-4xl font-medium text-[#F3EDE2]">
            Stitch Auraa Management
          </h1>
          <p className="mt-1 text-xs text-[#C9BFAF]">Signed in as {user?.email}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate({ name: 'home' })}
            className="press-effect min-h-[40px] border border-[#D2AD5C]/30 px-4 py-2 text-xs text-[#F3EDE2] hover:border-[#D2AD5C] cursor-pointer"
          >
            View Storefront
          </button>
          <button
            type="button"
            onClick={handleSignOut}
            className="press-effect inline-flex min-h-[40px] items-center gap-2 border border-[#D2AD5C]/30 px-4 py-2 text-xs text-[#C9BFAF] hover:border-[#D2AD5C] hover:text-[#F3EDE2] cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign out</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="no-scrollbar flex items-center gap-2 overflow-x-auto border-b border-[#D2AD5C]/15 pb-3">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`press-effect min-h-[38px] px-4 py-1.5 text-sm whitespace-nowrap shrink-0 cursor-pointer border ${
              tab === t.id
                ? 'border-[#D2AD5C] bg-[#D2AD5C] text-[#2C231F] font-semibold'
                : 'border-[#D2AD5C]/20 bg-[#2C231F] text-[#C9BFAF] hover:text-[#F3EDE2]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {banner && (
        <div
          role={banner.kind === 'err' ? 'alert' : 'status'}
          className={`flex items-center justify-between gap-3 border px-4 py-3 text-sm ${
            banner.kind === 'ok'
              ? 'border-[#D2AD5C]/40 bg-[#2C231F] text-[#F3EDE2]'
              : 'border-[#E8A87C]/50 bg-[#2C231F] text-[#E8A87C]'
          }`}
        >
          <span>{banner.text}</span>
          <button type="button" onClick={() => setBanner(null)} className="cursor-pointer p-1">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Email provider & unsent alert summary */}
      {!loading && (() => {
        const unsentOrders = orders.filter((o) => o.emailStatus !== 'sent').length;
        const unsentRequests = customRequests.filter((r) => r.emailStatus !== 'sent').length;
        const totalUnsent = unsentOrders + unsentRequests;
        const unconfigured = emailProvider !== null && !emailProvider.configured;
        if (!unconfigured && totalUnsent === 0) return null;
        return (
          <div className="border border-[#E8A87C]/40 bg-[#2C231F] px-4 py-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between text-xs text-[#E8A87C]">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                {unconfigured && (
                  <p>
                    Transactional email delivery is not configured yet. Add <strong className="text-[#F3EDE2]">RESEND_API_KEY + RESEND_FROM</strong> or <strong className="text-[#F3EDE2]">SMTP_*</strong> settings in Secrets to send automatic emails.
                  </p>
                )}
                {totalUnsent > 0 && (
                  <p className="text-[#F3EDE2]">
                    {totalUnsent} unsent email alert{totalUnsent === 1 ? '' : 's'} ({unsentOrders} order{unsentOrders === 1 ? '' : 's'}, {unsentRequests} custom request{unsentRequests === 1 ? '' : 's'}). Records are safely stored here and can be retried anytime.
                  </p>
                )}
              </div>
            </div>
            {totalUnsent > 0 && (
              <button
                type="button"
                onClick={() => setTab(unsentOrders > 0 ? 'orders' : 'custom')}
                className="press-effect border border-[#E8A87C]/50 px-3 py-1.5 text-xs text-[#F3EDE2] hover:border-[#D2AD5C] cursor-pointer whitespace-nowrap shrink-0"
              >
                Review unsent
              </button>
            )}
          </div>
        );
      })()}

      {/* One-time Seed prompt when DB is empty */}
      {!loading && products.length === 0 && (
        <div className="border border-[#D2AD5C]/35 bg-[#2C231F] p-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-serif text-2xl text-[#F3EDE2]">Database is empty</h2>
            <p className="mt-1 text-sm text-[#C9BFAF]">
              Import your 8 catalog sections, all real extracted products, and default Home copy into Firestore with one click.
            </p>
          </div>
          <button
            type="button"
            onClick={handleSeedCatalog}
            disabled={seeding}
            className="press-effect inline-flex min-h-[44px] items-center gap-2 bg-[#D2AD5C] px-6 py-2.5 text-sm font-semibold text-[#2C231F] hover:bg-[#DFBF75] disabled:opacity-60 cursor-pointer shrink-0"
          >
            <Database className="h-4 w-4" />
            <span>{seeding ? 'Importing…' : 'Import Catalog to Database'}</span>
          </button>
        </div>
      )}

      {loading && <p className="text-sm text-[#C9BFAF] py-8">Loading database records…</p>}

      {/* ── PRODUCTS TAB ── */}
      {!loading && tab === 'products' && (
        <div className="space-y-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#C9BFAF]" />
              <input
                type="search"
                value={prodSearch}
                onChange={(e) => setProdSearch(e.target.value)}
                placeholder="Search products by code, name, or section"
                className="min-h-[42px] w-full border border-[#D2AD5C]/25 bg-[#2C231F] pl-9 pr-4 py-2 text-sm text-[#F3EDE2] focus:border-[#D2AD5C] focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={startNewProduct}
              className="press-effect inline-flex min-h-[42px] items-center gap-2 bg-[#D2AD5C] px-5 py-2 text-sm font-semibold text-[#2C231F] cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Add Product</span>
            </button>
          </div>

          <div className="overflow-x-auto border border-[#D2AD5C]/20 bg-[#2C231F]">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#D2AD5C]/20 text-xs text-[#D2AD5C]">
                <tr>
                  <th className="px-4 py-3 font-medium">Item</th>
                  <th className="px-4 py-3 font-medium">Code</th>
                  <th className="px-4 py-3 font-medium">Section</th>
                  <th className="px-4 py-3 font-medium">Price</th>
                  <th className="px-4 py-3 font-medium">Stock</th>
                  <th className="px-4 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D2AD5C]/10">
                {filteredProducts.map((p) => (
                  <tr key={p.slug} className={p.hidden ? 'opacity-55' : ''}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <img src={p.images[0] ?? '/assets/catalog/logo/sa-mark.png'} alt="" className="h-10 w-10 object-contain bg-[#3F342F] p-1 shrink-0" />
                        <span className="text-[#F3EDE2]">{p.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 tnum text-[#C9BFAF]">{p.code ?? '—'}</td>
                    <td className="px-4 py-3 text-[#C9BFAF]">{p.section}</td>
                    <td className="px-4 py-3 tnum text-[#D2AD5C]">
                      {p.priceEur === null ? '—' : formatEur(p.priceEur)}
                      {p.discountPercent ? ` (-${p.discountPercent}%)` : ''}
                    </td>
                    <td className="px-4 py-3 text-[#C9BFAF]">{p.inStock ? 'In Stock' : 'Out'}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleHidden(p)}
                          className="press-effect p-1.5 border border-[#D2AD5C]/20 text-[#C9BFAF] hover:text-[#F3EDE2] cursor-pointer"
                          title={p.hidden ? 'Show on storefront' : 'Hide from storefront'}
                        >
                          {p.hidden ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingIsNew(false);
                            setNewImageUrl('');
                            setEditingProduct({ ...p, images: [...p.images] });
                          }}
                          className="press-effect border border-[#D2AD5C]/30 px-2.5 py-1 text-xs text-[#F3EDE2] hover:border-[#D2AD5C] cursor-pointer"
                        >
                          Edit
                        </button>
                        {deleteConfirmSlug === p.slug ? (
                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(p.slug)}
                            className="press-effect bg-[#8E3B2E] px-2.5 py-1 text-xs text-[#F3EDE2] cursor-pointer"
                          >
                            Confirm
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setDeleteConfirmSlug(p.slug)}
                            className="press-effect p-1.5 border border-[#D2AD5C]/20 text-[#C9BFAF] hover:text-[#E8A87C] cursor-pointer"
                            title="Delete product"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── SECTIONS TAB ── */}
      {!loading && tab === 'sections' && (
        <div className="space-y-5">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                setSectionIsNew(true);
                setEditingSection({
                  slug: '',
                  name: '',
                  shortName: '',
                  description: '',
                  featuredSlug: '',
                  sortOrder: sections.length + 1,
                });
              }}
              className="press-effect inline-flex min-h-[42px] items-center gap-2 bg-[#D2AD5C] px-5 py-2 text-sm font-semibold text-[#2C231F] cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Add Section</span>
            </button>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {sections.map((sec) => (
              <div key={sec.slug} className="border border-[#D2AD5C]/20 bg-[#2C231F] p-5 flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs tnum text-[#D2AD5C]">Order {sec.sortOrder} · {sec.slug}</p>
                  <h3 className="font-serif text-2xl text-[#F3EDE2] mt-1">{sec.name}</h3>
                  <p className="mt-1 text-sm text-[#C9BFAF]">{sec.description}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSectionIsNew(false);
                    setEditingSection({ ...sec });
                  }}
                  className="press-effect border border-[#D2AD5C]/30 px-3 py-1.5 text-xs text-[#F3EDE2] hover:border-[#D2AD5C] cursor-pointer shrink-0"
                >
                  Rename / Edit
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── ORDERS TAB ── */}
      {!loading && tab === 'orders' && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <p className="border border-[#D2AD5C]/15 bg-[#2C231F] p-10 text-center text-sm text-[#C9BFAF]">
              No customer orders yet.
            </p>
          ) : (
            orders.map((o) => (
              <div key={o.orderRef} className="border border-[#D2AD5C]/20 bg-[#2C231F] p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#D2AD5C]/15 pb-3">
                  <div>
                    <h3 className="font-serif text-2xl text-[#F3EDE2] tnum">{o.orderRef}</h3>
                    <p className="text-xs text-[#C9BFAF]">
                      {o.customer?.fullName} · {o.customer?.email} · {o.customer?.city}, {o.customer?.country}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="tnum text-base text-[#D2AD5C]">{formatEur(o.subtotalEur)}</span>
                    <select
                      value={o.status}
                      onChange={(e) => handleOrderStatusChange(o.orderRef, e.target.value as AdminOrder['status'])}
                      aria-label={`Status for order ${o.orderRef}`}
                      className="min-h-[38px] border border-[#D2AD5C]/30 bg-[#3F342F] px-3 text-xs text-[#F3EDE2] focus:border-[#D2AD5C] focus:outline-none cursor-pointer"
                    >
                      {ORDER_STATUSES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="text-xs text-[#C9BFAF] space-y-1">
                  <p>Address: {o.customer?.address}, {o.customer?.city} {o.customer?.postalCode}, {o.customer?.country}</p>
                  {o.customer?.phone && <p>Phone: {o.customer.phone}</p>}
                  {o.customer?.notes && <p>Notes: {o.customer.notes}</p>}
                  <p className="pt-1 text-[#F3EDE2]">
                    Items: {o.items.map((i) => `${i.name} × ${i.quantity}`).join(' · ')}
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#D2AD5C]/15 pt-3 text-xs">
                  <div className="flex items-center gap-2 text-[#C9BFAF]">
                    <Mail className="h-3.5 w-3.5 text-[#D2AD5C]" />
                    <span>
                      Email:{' '}
                      <span className={o.emailStatus === 'sent' ? 'text-[#D2AD5C]' : 'text-[#E8A87C]'}>
                        {o.emailStatus === 'sent'
                          ? 'Sent (owner + customer)'
                          : o.emailStatus === 'not_configured'
                            ? 'Not sent (email provider not set up)'
                            : o.emailStatus === 'failed'
                              ? `Not sent — failed (${o.emailLastError || 'retry'})`
                              : 'Not sent yet / pending'}
                      </span>
                    </span>
                  </div>
                  {o.emailStatus !== 'sent' && (
                    <button
                      type="button"
                      disabled={retryingRef === o.orderRef}
                      onClick={() => handleRetryOrderEmail(o)}
                      className="press-effect inline-flex min-h-[34px] items-center gap-1.5 border border-[#D2AD5C]/35 px-3 py-1 text-xs text-[#F3EDE2] hover:border-[#D2AD5C] disabled:opacity-50 cursor-pointer"
                    >
                      <RefreshCw className={`h-3 w-3 ${retryingRef === o.orderRef ? 'animate-spin' : ''}`} />
                      <span>{retryingRef === o.orderRef ? 'Sending…' : 'Retry Email'}</span>
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* ── CUSTOM REQUESTS TAB ── */}
      {!loading && tab === 'custom' && (
        <div className="space-y-4">
          {customRequests.length === 0 ? (
            <p className="border border-[#D2AD5C]/15 bg-[#2C231F] p-10 text-center text-sm text-[#C9BFAF]">
              No custom design requests yet.
            </p>
          ) : (
            customRequests.map((r) => (
              <div key={r.requestRef} className="border border-[#D2AD5C]/20 bg-[#2C231F] p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#D2AD5C]/15 pb-3">
                  <div>
                    <h3 className="font-serif text-2xl text-[#F3EDE2] tnum">{r.requestRef} · {r.garment}</h3>
                    <p className="text-xs text-[#C9BFAF]">
                      {r.customerName} · {r.customerEmail} · {r.customerCountry}
                    </p>
                  </div>
                  <select
                    value={r.status}
                    onChange={(e) => handleRequestStatusChange(r.requestRef, e.target.value as AdminCustomRequest['status'])}
                    className="min-h-[38px] border border-[#D2AD5C]/30 bg-[#3F342F] px-3 text-xs text-[#F3EDE2] cursor-pointer"
                  >
                    {REQUEST_STATUSES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div className="text-xs text-[#C9BFAF] grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <p>Fabric: <span className="text-[#F3EDE2]">{r.fabric}</span></p>
                  <p>Colours: <span className="text-[#F3EDE2]">{r.primaryColor || '—'} / {r.embroideryColor || '—'}</span></p>
                  {r.customerPhone && <p>Phone / WhatsApp: <span className="text-[#F3EDE2] tnum">{r.customerPhone}</span></p>}
                  {r.referenceProductCode && <p>Catalog Ref: <span className="text-[#D2AD5C]">{r.referenceProductCode}</span></p>}
                  {r.referenceFileName && <p>Attached photo: <span className="text-[#F3EDE2]">{r.referenceFileName}</span></p>}
                </div>
                {r.embroideryNotes && <p className="text-sm text-[#F3EDE2]/90">{r.embroideryNotes}</p>}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#D2AD5C]/15 pt-3 text-xs">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="inline-flex items-center gap-1.5 text-[#C9BFAF]">
                      <Mail className="h-3.5 w-3.5 text-[#D2AD5C]" />
                      <span className={r.emailStatus === 'sent' ? 'text-[#D2AD5C]' : 'text-[#E8A87C]'}>
                        {r.emailStatus === 'sent'
                          ? 'Email sent'
                          : r.emailStatus === 'not_configured'
                            ? 'Not sent (configure email)'
                            : r.emailStatus === 'failed'
                              ? 'Not sent — failed'
                              : 'Not sent yet / pending'}
                      </span>
                    </span>
                    {r.hasReferencePhoto && (
                      <button
                        type="button"
                        disabled={photoLoadingRef === r.requestRef}
                        onClick={() => handleViewReferencePhoto(r.requestRef)}
                        className="press-effect inline-flex min-h-[34px] items-center gap-1.5 border border-[#D2AD5C]/40 px-3 py-1 text-xs text-[#D2AD5C] hover:border-[#D2AD5C] cursor-pointer"
                      >
                        <ImageIcon className="h-3.5 w-3.5" />
                        <span>{photoLoadingRef === r.requestRef ? 'Loading…' : 'View Photo'}</span>
                      </button>
                    )}
                  </div>
                  {r.emailStatus !== 'sent' && (
                    <button
                      type="button"
                      disabled={retryingRef === r.requestRef}
                      onClick={() => handleRetryCustomEmail(r)}
                      className="press-effect inline-flex min-h-[34px] items-center gap-1.5 border border-[#D2AD5C]/35 px-3 py-1 text-xs text-[#F3EDE2] hover:border-[#D2AD5C] disabled:opacity-50 cursor-pointer"
                    >
                      <RefreshCw className={`h-3 w-3 ${retryingRef === r.requestRef ? 'animate-spin' : ''}`} />
                      <span>{retryingRef === r.requestRef ? 'Sending…' : 'Retry Email'}</span>
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* ── HOME TEXT TAB ── */}
      {!loading && tab === 'home' && (
        <form onSubmit={handleSaveHome} className="max-w-3xl space-y-5 border border-[#D2AD5C]/20 bg-[#2C231F] p-6 sm:p-8">
          <h2 className="font-serif text-2xl text-[#F3EDE2]">Edit Home Page Copy</h2>
          {[
            { key: 'heroKicker', label: 'Hero subtitle line', rows: 1 },
            { key: 'heroTitle', label: 'Hero main headline', rows: 1 },
            { key: 'heroLead', label: 'Hero intro paragraph', rows: 3 },
            { key: 'missionTitle', label: 'Mission heading', rows: 1 },
            { key: 'missionBody', label: 'Mission text', rows: 3 },
            { key: 'goalTitle', label: 'Goal heading', rows: 1 },
            { key: 'goalBody', label: 'Goal text', rows: 3 },
            { key: 'aboutTitle', label: 'About heading', rows: 1 },
            { key: 'aboutBody', label: 'About text', rows: 3 },
          ].map((field) => (
            <div key={field.key}>
              <label className="block text-xs text-[#C9BFAF] mb-1.5">{field.label}</label>
              {field.rows === 1 ? (
                <input
                  type="text"
                  value={homeContent[field.key as keyof HomeContent]}
                  onChange={(e) =>
                    setHomeContent((prev) => ({ ...prev, [field.key]: e.target.value }))
                  }
                  className="min-h-[42px] w-full border border-[#D2AD5C]/25 bg-[#3F342F] px-3.5 py-2 text-sm text-[#F3EDE2] focus:border-[#D2AD5C] focus:outline-none"
                />
              ) : (
                <textarea
                  rows={field.rows}
                  value={homeContent[field.key as keyof HomeContent]}
                  onChange={(e) =>
                    setHomeContent((prev) => ({ ...prev, [field.key]: e.target.value }))
                  }
                  className="w-full border border-[#D2AD5C]/25 bg-[#3F342F] px-3.5 py-2.5 text-sm text-[#F3EDE2] focus:border-[#D2AD5C] focus:outline-none"
                />
              )}
            </div>
          ))}
          <button
            type="submit"
            className="press-effect min-h-[44px] bg-[#D2AD5C] px-7 py-2.5 text-sm font-semibold text-[#2C231F] cursor-pointer"
          >
            Save Home Text
          </button>
        </form>
      )}

      {/* ── BACKUP & SECURITY TAB ── */}
      {!loading && tab === 'backup' && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="border border-[#D2AD5C]/20 bg-[#2C231F] p-6 space-y-4">
            <h2 className="font-serif text-2xl text-[#F3EDE2]">Database Backup</h2>
            <p className="text-sm text-[#C9BFAF]">
              Download a full JSON copy of your sections, products, Home page text, orders, and custom design requests to store safely off-server.
            </p>
            <button
              type="button"
              onClick={handleDownloadBackup}
              className="press-effect inline-flex min-h-[44px] items-center gap-2 bg-[#D2AD5C] px-6 py-2.5 text-sm font-semibold text-[#2C231F] cursor-pointer"
            >
              <Download className="h-4 w-4" />
              <span>Download Backup (JSON)</span>
            </button>
          </div>

          <div className="border border-[#D2AD5C]/20 bg-[#2C231F] p-6 space-y-4">
            <h2 className="font-serif text-2xl text-[#F3EDE2]">Import Real Catalog</h2>
            <p className="text-sm text-[#C9BFAF]">
              Populates or restores the default 8 catalog sections, 95 catalog products, and default Home text into the online database.
            </p>
            <button
              type="button"
              onClick={handleSeedCatalog}
              disabled={seeding}
              className="press-effect inline-flex min-h-[44px] items-center gap-2 border border-[#D2AD5C]/40 px-6 py-2.5 text-sm text-[#F3EDE2] hover:border-[#D2AD5C] cursor-pointer"
            >
              <Database className="h-4 w-4 text-[#D2AD5C]" />
              <span>{seeding ? 'Importing…' : 'Sync Catalog to Database'}</span>
            </button>
          </div>

          <div className="md:col-span-2 border border-[#D2AD5C]/20 bg-[#2C231F] p-6 space-y-4 text-sm text-[#C9BFAF]">
            <h3 className="font-serif text-xl text-[#D2AD5C]">Live Server Readiness</h3>
            {securityStatus ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <div className="border border-[#D2AD5C]/15 bg-[#3F342F] p-3">
                  <p className="text-[#C9BFAF]">Email Notifications</p>
                  <p className="mt-1 font-medium text-[#F3EDE2]">
                    {securityStatus.email.configured ? `Configured (${securityStatus.email.provider})` : 'Not set yet'}
                  </p>
                </div>
                <div className="border border-[#D2AD5C]/15 bg-[#3F342F] p-3">
                  <p className="text-[#C9BFAF]">Support Assistant AI</p>
                  <p className="mt-1 font-medium text-[#F3EDE2]">
                    {securityStatus.supportAiConfigured ? 'Configured' : 'Not set yet'}
                  </p>
                </div>
                <div className="border border-[#D2AD5C]/15 bg-[#3F342F] p-3">
                  <p className="text-[#C9BFAF]">Turnstile Verification</p>
                  <p className="mt-1 font-medium text-[#F3EDE2]">
                    {securityStatus.turnstileConfigured ? 'Active on server' : 'Not set yet'}
                  </p>
                </div>
                <div className="border border-[#D2AD5C]/15 bg-[#3F342F] p-3">
                  <p className="text-[#C9BFAF]">Public APP_URL (SEO)</p>
                  <p className="mt-1 font-medium text-[#F3EDE2]">
                    {securityStatus.appUrlConfigured ? 'Configured' : 'Using request host'}
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-xs text-[#C9BFAF]">Refresh to check server readiness.</p>
            )}
          </div>

          <div className="md:col-span-2 border border-[#D2AD5C]/20 bg-[#2C231F] p-6 space-y-3 text-sm text-[#C9BFAF]">
            <h3 className="font-serif text-xl text-[#D2AD5C]">Owner Account, Cloudflare &amp; Backup Setup</h3>
            <p>
              This console allows only the verified email <span className="text-[#F3EDE2]">{OWNER_ADMIN_EMAIL}</span>, enforced server-side in Firestore Security Rules and Express API token checks. Turn on <strong className="font-semibold text-[#F3EDE2]">2-Step Verification (MFA)</strong> in your Google Account security settings.
            </p>
            <ol className="list-decimal ps-5 space-y-1.5 text-xs sm:text-sm leading-relaxed">
              <li><strong className="text-[#F3EDE2]">Cloudflare DNS &amp; SSL:</strong> Add your custom domain in Cloudflare, turn on orange-cloud proxy, and set SSL/TLS mode to <strong>Full (strict)</strong>.</li>
              <li><strong className="text-[#F3EDE2]">WAF &amp; Bot Protection:</strong> Enable Bot Fight Mode and add a Cloudflare WAF rate-limit rule for <code>/api/*</code>.</li>
              <li><strong className="text-[#F3EDE2]">Turnstile Captcha:</strong> Create a Cloudflare Turnstile widget, then add <code>TURNSTILE_SECRET_KEY</code> in server Secrets so orders, custom requests, and support emails require human verification.</li>
              <li><strong className="text-[#F3EDE2]">Email Alerts:</strong> Add either <code>RESEND_API_KEY</code> + <code>RESEND_FROM</code> or <code>SMTP_*</code> variables in server Secrets to send instant owner alerts and customer confirmations.</li>
              <li><strong className="text-[#F3EDE2]">Off-Server Backups:</strong> Click <strong>Download Backup (JSON)</strong> weekly (and before major edits) and keep a copy in an encrypted drive or private Google Drive folder. To protect customer records, avoid sharing backup files publicly.</li>
            </ol>
          </div>
        </div>
      )}

      {/* ── PRODUCT EDITOR MODAL ── */}
      {editingProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A1411]/85 p-4 overflow-y-auto">
          <form
            onSubmit={handleSaveProduct}
            className="relative my-8 w-full max-w-2xl border border-[#D2AD5C]/30 bg-[#2C231F] p-6 sm:p-8 space-y-5 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-[#D2AD5C]/15 pb-3">
              <h2 className="font-serif text-2xl text-[#F3EDE2]">
                {editingIsNew ? 'Add Product' : `Edit ${editingProduct.name}`}
              </h2>
              <button type="button" onClick={() => setEditingProduct(null)} className="cursor-pointer p-1 text-[#C9BFAF]">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-[#C9BFAF] mb-1">Name *</label>
                <input
                  required
                  value={editingProduct.name}
                  onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                  className="min-h-[40px] w-full border border-[#D2AD5C]/25 bg-[#3F342F] px-3 text-sm text-[#F3EDE2]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#C9BFAF] mb-1">Product code</label>
                <input
                  value={editingProduct.code ?? ''}
                  onChange={(e) => setEditingProduct({ ...editingProduct, code: e.target.value })}
                  className="min-h-[40px] w-full border border-[#D2AD5C]/25 bg-[#3F342F] px-3 text-sm text-[#F3EDE2]"
                />
              </div>
              {editingIsNew && (
                <div>
                  <label className="block text-xs text-[#C9BFAF] mb-1">URL slug (auto if blank)</label>
                  <input
                    value={editingProduct.slug}
                    onChange={(e) => setEditingProduct({ ...editingProduct, slug: e.target.value })}
                    placeholder="e.g. p240-gold"
                    className="min-h-[40px] w-full border border-[#D2AD5C]/25 bg-[#3F342F] px-3 text-sm text-[#F3EDE2]"
                  />
                </div>
              )}
              <div>
                <label className="block text-xs text-[#C9BFAF] mb-1">Section</label>
                <select
                  value={editingProduct.section}
                  onChange={(e) => setEditingProduct({ ...editingProduct, section: e.target.value })}
                  className="min-h-[40px] w-full border border-[#D2AD5C]/25 bg-[#3F342F] px-3 text-sm text-[#F3EDE2]"
                >
                  {sections.map((s) => (
                    <option key={s.slug} value={s.slug}>{s.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#C9BFAF] mb-1">Price (EUR, blank for none)</label>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  value={editingProduct.priceEur ?? ''}
                  onChange={(e) =>
                    setEditingProduct({
                      ...editingProduct,
                      priceEur: e.target.value === '' ? null : Number(e.target.value),
                    })
                  }
                  className="tnum min-h-[40px] w-full border border-[#D2AD5C]/25 bg-[#3F342F] px-3 text-sm text-[#F3EDE2]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#C9BFAF] mb-1">Discount % (0–90)</label>
                <input
                  type="number"
                  min={0}
                  max={90}
                  value={editingProduct.discountPercent ?? 0}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, discountPercent: Number(e.target.value) })
                  }
                  className="tnum min-h-[40px] w-full border border-[#D2AD5C]/25 bg-[#3F342F] px-3 text-sm text-[#F3EDE2]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#C9BFAF] mb-1">Dimensions (optional)</label>
                <input
                  value={editingProduct.dimensions ?? ''}
                  onChange={(e) => setEditingProduct({ ...editingProduct, dimensions: e.target.value })}
                  className="min-h-[40px] w-full border border-[#D2AD5C]/25 bg-[#3F342F] px-3 text-sm text-[#F3EDE2]"
                />
              </div>
              <div className="flex items-center gap-6 pt-5 text-sm">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingProduct.inStock}
                    onChange={(e) => setEditingProduct({ ...editingProduct, inStock: e.target.checked })}
                  />
                  <span>In Stock</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingProduct.hidden}
                    onChange={(e) => setEditingProduct({ ...editingProduct, hidden: e.target.checked })}
                  />
                  <span>Hidden</span>
                </label>
              </div>
            </div>

            <div>
              <label className="block text-xs text-[#C9BFAF] mb-1">Description / visual note</label>
              <textarea
                rows={3}
                value={editingProduct.note}
                onChange={(e) => setEditingProduct({ ...editingProduct, note: e.target.value })}
                className="w-full border border-[#D2AD5C]/25 bg-[#3F342F] px-3 py-2 text-sm text-[#F3EDE2]"
              />
            </div>

            {/* Photo list & reorder */}
            <div className="space-y-2 border-t border-[#D2AD5C]/15 pt-4">
              <label className="block text-xs text-[#D2AD5C]">Photos (first photo is the main cover)</label>
              <ul className="space-y-2">
                {editingProduct.images.map((url, idx) => (
                  <li key={`${url}-${idx}`} className="flex items-center gap-2 border border-[#D2AD5C]/15 bg-[#3F342F] p-2 text-xs">
                    <img src={url} alt="" className="h-9 w-9 object-contain shrink-0 bg-[#2C231F]" />
                    <span className="truncate flex-1 text-[#C9BFAF]">{url}</span>
                    <button type="button" onClick={() => moveImage(idx, -1)} disabled={idx === 0} className="p-1 disabled:opacity-30 cursor-pointer"><ArrowUp className="h-3.5 w-3.5" /></button>
                    <button type="button" onClick={() => moveImage(idx, 1)} disabled={idx === editingProduct.images.length - 1} className="p-1 disabled:opacity-30 cursor-pointer"><ArrowDown className="h-3.5 w-3.5" /></button>
                    <button
                      type="button"
                      onClick={() =>
                        setEditingProduct({
                          ...editingProduct,
                          images: editingProduct.images.filter((_, i) => i !== idx),
                        })
                      }
                      className="p-1 text-[#E8A87C] cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newImageUrl}
                  onChange={(e) => setNewImageUrl(e.target.value)}
                  placeholder="/assets/catalog/products/... or https://..."
                  className="min-h-[38px] flex-1 border border-[#D2AD5C]/25 bg-[#3F342F] px-3 text-xs text-[#F3EDE2]"
                />
                <button
                  type="button"
                  onClick={() => {
                    const trimmed = newImageUrl.trim();
                    if (!trimmed || editingProduct.images.length >= 10) return;
                    if (!trimmed.startsWith('/') && !trimmed.startsWith('https://')) return;
                    setEditingProduct({ ...editingProduct, images: [...editingProduct.images, trimmed] });
                    setNewImageUrl('');
                  }}
                  className="press-effect border border-[#D2AD5C]/40 px-3 text-xs text-[#F3EDE2] cursor-pointer"
                >
                  Add photo
                </button>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-3">
              <button type="button" onClick={() => setEditingProduct(null)} className="border border-[#D2AD5C]/25 px-5 py-2 text-sm text-[#C9BFAF] cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="press-effect bg-[#D2AD5C] px-6 py-2 text-sm font-semibold text-[#2C231F] cursor-pointer">
                Save Product
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ── SECTION EDITOR MODAL ── */}
      {editingSection && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A1411]/85 p-4">
          <form
            onSubmit={handleSaveSection}
            className="w-full max-w-lg border border-[#D2AD5C]/30 bg-[#2C231F] p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[#D2AD5C]/15 pb-3">
              <h2 className="font-serif text-2xl text-[#F3EDE2]">
                {sectionIsNew ? 'Add Section' : 'Edit Section'}
              </h2>
              <button type="button" onClick={() => setEditingSection(null)} className="cursor-pointer p-1 text-[#C9BFAF]">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div>
              <label className="block text-xs text-[#C9BFAF] mb-1">Display name *</label>
              <input required value={editingSection.name} onChange={(e) => setEditingSection({ ...editingSection, name: e.target.value })} className="min-h-[40px] w-full border border-[#D2AD5C]/25 bg-[#3F342F] px-3 text-sm text-[#F3EDE2]" />
            </div>
            <div>
              <label className="block text-xs text-[#C9BFAF] mb-1">Short label *</label>
              <input required value={editingSection.shortName} onChange={(e) => setEditingSection({ ...editingSection, shortName: e.target.value })} className="min-h-[40px] w-full border border-[#D2AD5C]/25 bg-[#3F342F] px-3 text-sm text-[#F3EDE2]" />
            </div>
            {sectionIsNew && (
              <div>
                <label className="block text-xs text-[#C9BFAF] mb-1">URL slug (auto if blank)</label>
                <input value={editingSection.slug} onChange={(e) => setEditingSection({ ...editingSection, slug: e.target.value })} className="min-h-[40px] w-full border border-[#D2AD5C]/25 bg-[#3F342F] px-3 text-sm text-[#F3EDE2]" />
              </div>
            )}
            <div>
              <label className="block text-xs text-[#C9BFAF] mb-1">Description</label>
              <textarea rows={2} value={editingSection.description} onChange={(e) => setEditingSection({ ...editingSection, description: e.target.value })} className="w-full border border-[#D2AD5C]/25 bg-[#3F342F] px-3 py-2 text-sm text-[#F3EDE2]" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-[#C9BFAF] mb-1">Featured product slug</label>
                <input value={editingSection.featuredSlug} onChange={(e) => setEditingSection({ ...editingSection, featuredSlug: e.target.value })} className="min-h-[40px] w-full border border-[#D2AD5C]/25 bg-[#3F342F] px-3 text-sm text-[#F3EDE2]" />
              </div>
              <div>
                <label className="block text-xs text-[#C9BFAF] mb-1">Sort order</label>
                <input type="number" min={0} value={editingSection.sortOrder} onChange={(e) => setEditingSection({ ...editingSection, sortOrder: Number(e.target.value) })} className="tnum min-h-[40px] w-full border border-[#D2AD5C]/25 bg-[#3F342F] px-3 text-sm text-[#F3EDE2]" />
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setEditingSection(null)} className="border border-[#D2AD5C]/25 px-5 py-2 text-sm text-[#C9BFAF] cursor-pointer">Cancel</button>
              <button type="submit" className="press-effect bg-[#D2AD5C] px-6 py-2 text-sm font-semibold text-[#2C231F] cursor-pointer">Save Section</button>
            </div>
          </form>
        </div>
      )}

      {/* ── PRIVATE REFERENCE PHOTO PREVIEW MODAL ── */}
      {viewingPhoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A1411]/90 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setViewingPhoto(null)}
        >
          <div
            className="w-full max-w-2xl border border-[#D2AD5C]/30 bg-[#2C231F] p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#D2AD5C]/15 pb-3">
              <div>
                <h2 className="font-serif text-xl text-[#F3EDE2]">Reference Photo — {viewingPhoto.ref}</h2>
                <p className="text-xs text-[#C9BFAF]">{viewingPhoto.attachment.fileName}</p>
              </div>
              <button type="button" onClick={() => setViewingPhoto(null)} className="cursor-pointer p-1 text-[#C9BFAF]">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex items-center justify-center bg-[#1F1815] p-4 max-h-[65vh] overflow-auto">
              <img
                src={viewingPhoto.attachment.dataUrl}
                alt={`Reference photo for ${viewingPhoto.ref}`}
                className="max-h-[58vh] w-auto object-contain"
              />
            </div>
            <div className="flex justify-end gap-3">
              <a
                href={viewingPhoto.attachment.dataUrl}
                download={viewingPhoto.attachment.fileName || `${viewingPhoto.ref}.jpg`}
                className="press-effect inline-flex min-h-[38px] items-center gap-2 border border-[#D2AD5C]/40 px-4 py-1.5 text-xs text-[#D2AD5C] hover:border-[#D2AD5C]"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download Photo</span>
              </a>
              <button
                type="button"
                onClick={() => setViewingPhoto(null)}
                className="press-effect min-h-[38px] bg-[#D2AD5C] px-5 py-1.5 text-xs font-semibold text-[#2C231F] cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
