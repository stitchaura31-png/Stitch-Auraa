import React, { useState } from 'react';
import { Check, Minus, Plus, Search, Trash2 } from 'lucide-react';
import { getProductAlt, ProductImage } from '../components/ProductImage';
import { TurnstileWidget } from '../components/TurnstileWidget';
import { useCatalog } from '../context/CatalogContext';
import { formatEur, getEffectivePrice } from '../data/catalog';
import { createOrderInDb, lookupOrderStatus } from '../lib/storefrontDb';
import type { CartItem, OrderRecord, PageRoute } from '../types';

interface CartPageProps {
  items: CartItem[];
  onUpdateQty: (slug: string, qty: number) => void;
  onRemove: (slug: string) => void;
  onNavigate: (route: PageRoute) => void;
}

export function CartPage({ items, onUpdateQty, onRemove, onNavigate }: CartPageProps) {
  const { getProductBySlug } = useCatalog();
  const resolved = items
    .map((item) => {
      const product = getProductBySlug(item.slug);
      if (!product) return null;
      const unit = getEffectivePrice(product) ?? 0;
      return { item, product, unit, lineTotal: unit * item.quantity };
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null);

  const subtotal = resolved.reduce((sum, entry) => sum + entry.lineTotal, 0);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8 animate-page-settle">
      <div className="border-b border-[#D2AD5C]/20 pb-6">
        <h1 className="font-serif text-3xl sm:text-5xl font-medium text-[#F3EDE2]">Shopping Cart</h1>
      </div>

      {resolved.length === 0 ? (
        <div className="py-20 text-center">
          <p className="font-serif text-2xl text-[#F3EDE2]">Your cart is currently empty</p>
          <p className="mt-2 text-sm text-[#C9BFAF]">
            Explore our catalog to add embroidered vestments, shrouds, stoles, or flags.
          </p>
          <button
            type="button"
            onClick={() => onNavigate({ name: 'products' })}
            className="press-effect mt-6 min-h-[46px] bg-[#D2AD5C] px-7 py-3 text-sm font-semibold text-[#2C231F] hover:bg-[#DFBF75] cursor-pointer"
          >
            Browse Catalog
          </button>
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12 items-start">
          <ul className="lg:col-span-8 divide-y divide-[#D2AD5C]/15 border-y border-[#D2AD5C]/15">
            {resolved.map(({ item, product, unit, lineTotal }) => (
              <li key={item.slug} className="flex flex-col gap-4 py-6 sm:flex-row sm:items-center">
                <button
                  type="button"
                  onClick={() => onNavigate({ name: 'product', slug: product.slug })}
                  className="h-28 w-24 shrink-0 border border-[#D2AD5C]/15 bg-[#2C231F] p-2 cursor-pointer"
                >
                  <ProductImage src={product.images[0]} alt={getProductAlt(product)} className="h-full w-full" />
                </button>
                <div className="flex-1 min-w-0">
                  <h2 className="font-serif text-2xl text-[#F3EDE2]">{product.name}</h2>
                  <p className="mt-1 text-xs text-[#C9BFAF] tnum">
                    {product.code ? `Code ${product.code} · ` : ''}
                    {formatEur(unit)} each
                  </p>
                </div>
                <div className="flex items-center justify-between gap-6 sm:justify-end">
                  <div className="inline-flex items-center border border-[#D2AD5C]/30">
                    <button
                      type="button"
                      onClick={() => onUpdateQty(item.slug, item.quantity - 1)}
                      className="press-effect flex h-9 w-9 items-center justify-center text-[#F3EDE2] hover:bg-[#2C231F] cursor-pointer"
                      aria-label={`Decrease quantity of ${product.name}`}
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="tnum w-9 text-center text-sm">{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => onUpdateQty(item.slug, item.quantity + 1)}
                      className="press-effect flex h-9 w-9 items-center justify-center text-[#F3EDE2] hover:bg-[#2C231F] cursor-pointer"
                      aria-label={`Increase quantity of ${product.name}`}
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <span className="tnum w-24 text-right text-base font-medium text-[#D2AD5C]">
                    {formatEur(lineTotal)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onRemove(item.slug)}
                    className="press-effect p-2 text-[#C9BFAF] hover:text-[#D2AD5C] cursor-pointer"
                    aria-label={`Remove ${product.name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>

          <aside className="lg:col-span-4 border border-[#D2AD5C]/20 bg-[#2C231F] p-6 space-y-5">
            <h2 className="font-serif text-2xl font-medium text-[#F3EDE2]">Order Summary</h2>
            <div className="space-y-2.5 border-y border-[#D2AD5C]/15 py-4 text-sm">
              <div className="flex justify-between">
                <span className="text-[#C9BFAF]">Subtotal (EUR)</span>
                <span className="tnum text-[#F3EDE2]">{formatEur(subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#C9BFAF]">International shipping</span>
                <span className="text-[#C9BFAF]">Confirmed after request</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#C9BFAF]">Payment method</span>
                <span className="text-[#F3EDE2]">Bank transfer</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate({ name: 'checkout' })}
              className="press-effect flex w-full min-h-[48px] items-center justify-center bg-[#D2AD5C] px-6 py-3 text-sm font-semibold text-[#2C231F] hover:bg-[#DFBF75] cursor-pointer"
            >
              Proceed to Checkout
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ name: 'products' })}
              className="press-effect flex w-full min-h-[42px] items-center justify-center text-sm text-[#C9BFAF] hover:text-[#D2AD5C] cursor-pointer"
            >
              Continue browsing
            </button>
          </aside>
        </div>
      )}
    </div>
  );
}

interface CheckoutPageProps {
  items: CartItem[];
  onPlaceOrder: (order: OrderRecord) => void;
  onNavigate: (route: PageRoute) => void;
}

export function CheckoutPage({ items, onPlaceOrder, onNavigate }: CheckoutPageProps) {
  const { getProductBySlug } = useCatalog();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [turnstileActive, setTurnstileActive] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [turnstileReset, setTurnstileReset] = useState(0);

  const resolved = items
    .map((item) => {
      const product = getProductBySlug(item.slug);
      if (!product || product.priceEur === null) return null;
      const unit = getEffectivePrice(product) ?? 0;
      return {
        slug: product.slug,
        ...(product.code ? { code: product.code } : {}),
        name: product.name,
        unitPriceEur: unit,
        quantity: item.quantity,
        lineTotalEur: unit * item.quantity,
        image: product.images[0],
      };
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null);

  const subtotal = resolved.reduce((sum, entry) => sum + entry.lineTotalEur, 0);

  if (resolved.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <h1 className="font-serif text-3xl text-[#F3EDE2]">No items in checkout</h1>
        <p className="mt-2 text-sm text-[#C9BFAF]">Add catalog pieces to your cart before submitting an order request.</p>
        <button
          type="button"
          onClick={() => onNavigate({ name: 'products' })}
          className="press-effect mt-6 bg-[#D2AD5C] px-6 py-3 text-sm font-semibold text-[#2C231F] cursor-pointer"
        >
          Explore Vestments
        </button>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!fullName.trim() || !email.trim() || !country.trim() || !city.trim() || !address.trim()) {
      setError('Please complete all required contact and shipping address fields.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (turnstileActive && !turnstileToken) {
      setError('Please complete the human verification check before placing your order.');
      return;
    }

    const orderRef = `SA-${Date.now().toString(36).toUpperCase().slice(-6)}`;
    setSubmitting(true);
    try {
      // 1. Strictly recalculate prices, discounts, and availability on the server
      const calcRes = await fetch('/api/orders/calculate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderRef,
          customerEmail: email.trim(),
          customerName: fullName.trim(),
          items: resolved.map((entry) => ({ slug: entry.slug, quantity: entry.quantity })),
        }),
      });
      const calcData = await calcRes.json();
      if (!calcRes.ok || !Array.isArray(calcData.items)) {
        setError(typeof calcData?.error === 'string' ? calcData.error : 'Unable to verify item prices right now.');
        return;
      }

      const serverItems = calcData.items.map((item: Record<string, unknown>) => ({
        slug: String(item.slug),
        ...(typeof item.code === 'string' && item.code ? { code: item.code } : {}),
        name: String(item.name),
        unitPriceEur: Number(item.unitPriceEur),
        quantity: Number(item.quantity),
        lineTotalEur: Number(item.lineTotalEur),
        image: String(item.image ?? ''),
      }));
      const serverSubtotal = Math.round(Number(calcData.subtotalEur) * 100) / 100;

      const record: OrderRecord = {
        orderRef,
        createdAt: new Date().toISOString(),
        status: 'Pending Review',
        paymentMethod: 'Bank Transfer / Order Request',
        paymentProvider: 'bank_transfer',
        paymentStatus: 'awaiting_confirmation',
        items: serverItems,
        subtotalEur: serverSubtotal,
        customer: {
          fullName: fullName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          country: country.trim(),
          city: city.trim(),
          postalCode: postalCode.trim(),
          address: address.trim(),
          notes: notes.trim(),
        },
        emailStatus: 'pending',
      };

      // 2. Persist order atomically in Firestore (independent of email delivery)
      await createOrderInDb(record);

      // 3. Trigger owner + customer email notifications (non-blocking if email fails/unconfigured)
      try {
        const notifyRes = await fetch('/api/notify/order', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            orderRef: record.orderRef,
            items: serverItems.map((i: { slug: string; quantity: number }) => ({
              slug: i.slug,
              quantity: i.quantity,
            })),
            customer: record.customer,
            ...(turnstileToken ? { turnstileToken } : {}),
          }),
        });
        if (notifyRes.ok) {
          const notifyData = (await notifyRes.json()) as {
            emailStatus?: OrderRecord['emailStatus'];
            ownerNotified?: boolean;
            customerNotified?: boolean;
          };
          record.emailStatus = notifyData.emailStatus ?? 'pending';
          record.ownerNotified = Boolean(notifyData.ownerNotified);
          record.customerNotified = Boolean(notifyData.customerNotified);
        }
      } catch {
        record.emailStatus = 'failed';
      }

      onPlaceOrder(record);
      onNavigate({ name: 'order-confirmation', orderRef });
    } catch {
      setError('Unable to save your order right now. Please try again or email stitchaura31@gmail.com.');
    } finally {
      setSubmitting(false);
      setTurnstileReset((n) => n + 1);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8 animate-page-settle">
      <div className="border-b border-[#D2AD5C]/20 pb-6">
        <p className="text-xs tracking-[0.14em] text-[#D2AD5C]">Bank Transfer / Order Request</p>
        <h1 className="mt-2 font-serif text-3xl sm:text-5xl font-medium text-[#F3EDE2]">Checkout</h1>
      </div>

      <form onSubmit={handleSubmit} className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12 items-start" noValidate>
        <div className="lg:col-span-7 space-y-6">
          <p className="border border-[#D2AD5C]/25 bg-[#2C231F] px-4 py-3 text-xs leading-relaxed text-[#C9BFAF]">
            Payment note: Orders are saved directly to Stitch Auraa as a bank transfer / order request. No card details are collected here — shipping and bank transfer instructions are confirmed with you after review.
          </p>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="co-name" className="block text-sm text-[#C9BFAF] mb-1.5">Full name *</label>
              <input id="co-name" type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)} className="min-h-[44px] w-full border border-[#D2AD5C]/25 bg-[#2C231F] px-3.5 py-2.5 text-sm text-[#F3EDE2] focus:border-[#D2AD5C] focus:outline-none" />
            </div>
            <div>
              <label htmlFor="co-email" className="block text-sm text-[#C9BFAF] mb-1.5">Email address *</label>
              <input id="co-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="min-h-[44px] w-full border border-[#D2AD5C]/25 bg-[#2C231F] px-3.5 py-2.5 text-sm text-[#F3EDE2] focus:border-[#D2AD5C] focus:outline-none" />
            </div>
            <div>
              <label htmlFor="co-phone" className="block text-sm text-[#C9BFAF] mb-1.5">Phone / WhatsApp</label>
              <input id="co-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="min-h-[44px] w-full border border-[#D2AD5C]/25 bg-[#2C231F] px-3.5 py-2.5 text-sm text-[#F3EDE2] focus:border-[#D2AD5C] focus:outline-none" />
            </div>
            <div>
              <label htmlFor="co-country" className="block text-sm text-[#C9BFAF] mb-1.5">Country *</label>
              <input id="co-country" type="text" required value={country} onChange={(e) => setCountry(e.target.value)} className="min-h-[44px] w-full border border-[#D2AD5C]/25 bg-[#2C231F] px-3.5 py-2.5 text-sm text-[#F3EDE2] focus:border-[#D2AD5C] focus:outline-none" />
            </div>
            <div>
              <label htmlFor="co-city" className="block text-sm text-[#C9BFAF] mb-1.5">City *</label>
              <input id="co-city" type="text" required value={city} onChange={(e) => setCity(e.target.value)} className="min-h-[44px] w-full border border-[#D2AD5C]/25 bg-[#2C231F] px-3.5 py-2.5 text-sm text-[#F3EDE2] focus:border-[#D2AD5C] focus:outline-none" />
            </div>
            <div>
              <label htmlFor="co-postal" className="block text-sm text-[#C9BFAF] mb-1.5">Postal code</label>
              <input id="co-postal" type="text" value={postalCode} onChange={(e) => setPostalCode(e.target.value)} className="min-h-[44px] w-full border border-[#D2AD5C]/25 bg-[#2C231F] px-3.5 py-2.5 text-sm text-[#F3EDE2] focus:border-[#D2AD5C] focus:outline-none" />
            </div>
          </div>

          <div>
            <label htmlFor="co-address" className="block text-sm text-[#C9BFAF] mb-1.5">Street address *</label>
            <input id="co-address" type="text" required value={address} onChange={(e) => setAddress(e.target.value)} className="min-h-[44px] w-full border border-[#D2AD5C]/25 bg-[#2C231F] px-3.5 py-2.5 text-sm text-[#F3EDE2] focus:border-[#D2AD5C] focus:outline-none" />
          </div>

          <div>
            <label htmlFor="co-notes" className="block text-sm text-[#C9BFAF] mb-1.5">Order notes or sizing remarks (optional)</label>
            <textarea id="co-notes" rows={3} maxLength={1000} value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full border border-[#D2AD5C]/25 bg-[#2C231F] px-3.5 py-2.5 text-sm text-[#F3EDE2] focus:border-[#D2AD5C] focus:outline-none" />
          </div>

          {error && <p className="text-sm text-[#E8A87C]" role="alert">{error}</p>}
        </div>

        <aside className="lg:col-span-5 border border-[#D2AD5C]/20 bg-[#2C231F] p-6 space-y-5">
          <h2 className="font-serif text-2xl font-medium text-[#F3EDE2]">Order Summary</h2>
          <ul className="divide-y divide-[#D2AD5C]/15">
            {resolved.map((entry) => (
              <li key={entry.slug} className="flex items-center gap-3 py-3 text-sm">
                <div className="h-14 w-12 shrink-0 border border-[#D2AD5C]/15 bg-[#3F342F] p-1">
                  <ProductImage src={entry.image} alt={entry.name} className="h-full w-full" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="truncate text-[#F3EDE2]">{entry.name}</p>
                  <p className="text-xs text-[#C9BFAF] tnum">Qty {entry.quantity} × {formatEur(entry.unitPriceEur)}</p>
                </div>
                <span className="tnum text-[#D2AD5C]">{formatEur(entry.lineTotalEur)}</span>
              </li>
            ))}
          </ul>

          <div className="border-t border-[#D2AD5C]/20 pt-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-[#C9BFAF]">Items subtotal</span>
              <span className="tnum font-serif text-2xl text-[#F3EDE2]">{formatEur(subtotal)}</span>
            </div>
            <p className="text-xs text-[#C9BFAF]">
              Payment method: Bank Transfer / Order Request. Bank transfer instructions are sent once shipping and availability are confirmed.
            </p>
          </div>

          <TurnstileWidget
            onToken={setTurnstileToken}
            onActiveChange={setTurnstileActive}
            resetSignal={turnstileReset}
            size="flexible"
          />

          <button
            type="submit"
            disabled={submitting}
            className="press-effect flex w-full min-h-[48px] items-center justify-center bg-[#D2AD5C] px-6 py-3 text-sm font-semibold text-[#2C231F] hover:bg-[#DFBF75] disabled:opacity-60 cursor-pointer"
          >
            {submitting ? 'Saving Order…' : 'Place Order Request'}
          </button>
        </aside>
      </form>
    </div>
  );
}

interface OrderConfirmationPageProps {
  order?: OrderRecord;
  orderRef: string;
  onNavigate: (route: PageRoute) => void;
}

export function OrderConfirmationPage({ order, orderRef, onNavigate }: OrderConfirmationPageProps) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 animate-page-settle">
      <div className="border border-[#D2AD5C]/30 bg-[#2C231F] p-7 sm:p-10 space-y-6">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center border border-[#D2AD5C]/50 text-[#D2AD5C]">
            <Check className="h-5 w-5" strokeWidth={1.8} />
          </span>
          <div>
            <p className="text-xs tracking-[0.12em] text-[#D2AD5C]">Order Request Saved</p>
            <h1 className="font-serif text-3xl text-[#F3EDE2]">Reference {orderRef}</h1>
          </div>
        </div>

        {order ? (
          <>
            <div className="border-y border-[#D2AD5C]/15 py-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
              <div>
                <p className="text-xs text-[#C9BFAF]">Customer</p>
                <p className="text-[#F3EDE2]">{order.customer.fullName}</p>
                <p className="text-xs text-[#C9BFAF]">{order.customer.email}</p>
              </div>
              <div>
                <p className="text-xs text-[#C9BFAF]">Status</p>
                <p className="text-[#D2AD5C]">{order.status}</p>
                <p className="text-xs text-[#C9BFAF]">{order.paymentMethod}</p>
              </div>
            </div>

            <ul className="divide-y divide-[#D2AD5C]/15 text-sm">
              {order.items.map((item) => (
                <li key={item.slug} className="flex justify-between gap-4 py-2.5">
                  <span className="text-[#F3EDE2]">
                    {item.name} {item.code ? `(${item.code})` : ''} × {item.quantity}
                  </span>
                  <span className="tnum text-[#D2AD5C]">{formatEur(item.lineTotalEur)}</span>
                </li>
              ))}
            </ul>

            <div className="flex justify-between border-t border-[#D2AD5C]/20 pt-4">
              <span className="text-sm text-[#C9BFAF]">Subtotal (EUR, shipping confirmed separately)</span>
              <span className="tnum font-serif text-2xl text-[#F3EDE2]">{formatEur(order.subtotalEur)}</span>
            </div>
          </>
        ) : (
          <p className="text-sm text-[#C9BFAF]">
            Your order reference is <span className="tnum text-[#D2AD5C]">{orderRef}</span>. Use Order Tracking below to check its status anytime.
          </p>
        )}

        <p className="text-xs leading-relaxed text-[#C9BFAF]">
          {order?.emailStatus === 'sent'
            ? 'Your order is saved and confirmation emails have been sent to you and Stitch Auraa.'
            : 'Your order is safely saved in our online database and visible to Stitch Auraa. If you do not receive a confirmation email shortly, you can always reach us on WhatsApp at +92 3336 343580 with your order reference.'}
        </p>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => onNavigate({ name: 'order-tracking', orderRef })}
            className="press-effect min-h-[44px] bg-[#D2AD5C] px-6 py-2.5 text-sm font-semibold text-[#2C231F] cursor-pointer"
          >
            Track this order
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ name: 'products' })}
            className="press-effect min-h-[44px] border border-[#D2AD5C]/35 px-6 py-2.5 text-sm text-[#F3EDE2] hover:border-[#D2AD5C] cursor-pointer"
          >
            Continue browsing
          </button>
        </div>
      </div>
    </div>
  );
}

interface OrderTrackingPageProps {
  orders: OrderRecord[];
  initialRef?: string;
}

export function OrderTrackingPage({ orders, initialRef = '' }: OrderTrackingPageProps) {
  const [queryRef, setQueryRef] = useState(initialRef);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [statusResult, setStatusResult] = useState<{
    orderRef: string;
    status: string;
    subtotalEur: number;
    itemCount: number;
  } | null>(null);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = queryRef.trim().toUpperCase();
    if (!cleaned) return;
    setLoading(true);
    setSearched(true);
    try {
      const live = await lookupOrderStatus(cleaned);
      setStatusResult(live);
    } catch {
      setStatusResult(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8 animate-page-settle">
      <div className="border-b border-[#D2AD5C]/20 pb-6">
        <h1 className="font-serif text-3xl sm:text-5xl font-medium text-[#F3EDE2]">Order Tracking</h1>
        <p className="mt-3 text-sm sm:text-base text-[#C9BFAF]">
          Enter your Stitch Auraa order reference (for example, SA-XXXXXX) to check its live status. For your privacy, no personal contact details are shown publicly.
        </p>
      </div>

      <form onSubmit={handleLookup} className="mt-8 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#C9BFAF]" />
          <input
            type="text"
            value={queryRef}
            onChange={(e) => setQueryRef(e.target.value)}
            placeholder="Order reference number (SA-XXXXXX)"
            aria-label="Order reference number"
            className="tnum min-h-[46px] w-full border border-[#D2AD5C]/25 bg-[#2C231F] pl-10 pr-4 py-2.5 text-sm text-[#F3EDE2] focus:border-[#D2AD5C] focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="press-effect min-h-[46px] bg-[#D2AD5C] px-7 py-2.5 text-sm font-semibold text-[#2C231F] hover:bg-[#DFBF75] disabled:opacity-60 cursor-pointer whitespace-nowrap"
        >
          {loading ? 'Checking…' : 'Look up order'}
        </button>
      </form>

      {searched && !loading && (
        <div className="mt-8 border border-[#D2AD5C]/20 bg-[#2C231F] p-6">
          {statusResult ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#D2AD5C]/15 pb-3">
                <h2 className="font-serif text-2xl text-[#F3EDE2] tnum">{statusResult.orderRef}</h2>
                <span className="text-sm font-medium text-[#D2AD5C]">{statusResult.status}</span>
              </div>
              <p className="text-sm text-[#C9BFAF] tnum">
                Items: <span className="text-[#F3EDE2]">{statusResult.itemCount}</span> · Subtotal:{' '}
                <span className="text-[#D2AD5C]">{formatEur(statusResult.subtotalEur)}</span>
              </p>
            </div>
          ) : (
            <p className="text-sm text-[#C9BFAF]">
              No order matching <span className="tnum text-[#F3EDE2]">{queryRef}</span> was found. Please check the reference code (format SA-XXXXXX).
            </p>
          )}
        </div>
      )}

      {orders.length > 0 && (
        <div className="mt-10 space-y-3">
          <h2 className="font-serif text-xl text-[#F3EDE2]">Orders placed in this browser</h2>
          <ul className="divide-y divide-[#D2AD5C]/15 border-y border-[#D2AD5C]/15 text-sm">
            {orders.map((o) => (
              <li key={o.orderRef} className="flex items-center justify-between gap-4 py-3">
                <button
                  type="button"
                  onClick={() => setQueryRef(o.orderRef)}
                  className="tnum text-[#D2AD5C] hover:underline cursor-pointer"
                >
                  {o.orderRef}
                </button>
                <span className="tnum text-[#F3EDE2]">{formatEur(o.subtotalEur)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
