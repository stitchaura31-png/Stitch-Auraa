import { useEffect, useState } from 'react';
import { CartDrawer } from './components/CartDrawer';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { SeoHead } from './components/SeoHead';
import { SupportWidget } from './components/SupportWidget';
import { CatalogProvider, useCatalog } from './context/CatalogContext';
import { I18nProvider } from './context/I18nContext';
import { AdminPage } from './pages/AdminPage';
import { CartPage, CheckoutPage, OrderConfirmationPage, OrderTrackingPage } from './pages/CartAndCheckoutPages';
import { CustomDesignPage } from './pages/CustomDesignPage';
import { HomePage } from './pages/HomePage';
import { ContactPage, PrivacyPage, ReturnsPage, ShippingPage, SizeGuidePage, TermsPage } from './pages/InfoPages';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { ProductsPage } from './pages/ProductsPage';
import type { CartItem, CustomRequestRecord, OrderRecord, PageRoute } from './types';

const CART_STORAGE_KEY = 'stitch_auraa_cart_v1';
const ORDERS_STORAGE_KEY = 'stitch_auraa_orders_v1';
const CUSTOM_STORAGE_KEY = 'stitch_auraa_custom_v1';

function parseHash(hash: string): PageRoute {
  const clean = hash.replace(/^#\/?/, '').trim();
  if (!clean) return { name: 'home' };

  const [seg0, seg1] = clean.split('/').map(decodeURIComponent);
  if (seg0 === 'products') {
    return { name: 'products', section: seg1 || undefined };
  }
  if (seg0 === 'product' && seg1) return { name: 'product', slug: seg1 };
  if (seg0 === 'custom-design') return { name: 'custom-design', refSlug: seg1 || undefined };
  if (seg0 === 'cart') return { name: 'cart' };
  if (seg0 === 'checkout') return { name: 'checkout' };
  if (seg0 === 'order-confirmation' && seg1) return { name: 'order-confirmation', orderRef: seg1 };
  if (seg0 === 'track') return { name: 'order-tracking', orderRef: seg1 || undefined };
  if (seg0 === 'contact') return { name: 'contact' };
  if (seg0 === 'size-guide') return { name: 'size-guide' };
  if (seg0 === 'shipping') return { name: 'shipping' };
  if (seg0 === 'returns') return { name: 'returns' };
  if (seg0 === 'privacy') return { name: 'privacy' };
  if (seg0 === 'terms') return { name: 'terms' };
  // Unlisted private owner console — zero links anywhere in the customer UI
  if (seg0 === 'studio-owner') return { name: 'studio-owner' };
  return { name: 'home' };
}

function toHash(route: PageRoute): string {
  switch (route.name) {
    case 'home': return '#/';
    case 'products': return route.section ? `#/products/${encodeURIComponent(route.section)}` : '#/products';
    case 'product': return `#/product/${encodeURIComponent(route.slug)}`;
    case 'custom-design': return route.refSlug ? `#/custom-design/${encodeURIComponent(route.refSlug)}` : '#/custom-design';
    case 'cart': return '#/cart';
    case 'checkout': return '#/checkout';
    case 'order-confirmation': return `#/order-confirmation/${encodeURIComponent(route.orderRef)}`;
    case 'order-tracking': return route.orderRef ? `#/track/${encodeURIComponent(route.orderRef)}` : '#/track';
    case 'contact': return '#/contact';
    case 'size-guide': return '#/size-guide';
    case 'shipping': return '#/shipping';
    case 'returns': return '#/returns';
    case 'privacy': return '#/privacy';
    case 'terms': return '#/terms';
    case 'studio-owner': return '#/studio-owner';
  }
}

function safeLoad<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function AppShell() {
  const { refreshCatalog } = useCatalog();
  const [route, setRoute] = useState<PageRoute>(() => parseHash(window.location.hash));
  const [cart, setCart] = useState<CartItem[]>(() => safeLoad<CartItem[]>(CART_STORAGE_KEY, []));
  const [orders, setOrders] = useState<OrderRecord[]>(() => safeLoad<OrderRecord[]>(ORDERS_STORAGE_KEY, []));
  const [customRequests, setCustomRequests] = useState<CustomRequestRecord[]>(() =>
    safeLoad<CustomRequestRecord[]>(CUSTOM_STORAGE_KEY, [])
  );
  const [cartOpen, setCartOpen] = useState(false);

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHash(window.location.hash));
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      window.localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
    } catch {
      // ignore
    }
  }, [orders]);

  useEffect(() => {
    try {
      window.localStorage.setItem(CUSTOM_STORAGE_KEY, JSON.stringify(customRequests));
    } catch {
      // ignore
    }
  }, [customRequests]);

  const navigate = (next: PageRoute) => {
    const nextHash = toHash(next);
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    } else {
      setRoute(next);
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  };

  const addToCart = (slug: string, qty: number, openDrawer = true) => {
    setCart((prev) => {
      const idx = prev.findIndex((item) => item.slug === slug);
      if (idx === -1) return [...prev, { slug, quantity: Math.max(1, qty) }];
      const next = [...prev];
      next[idx] = { ...next[idx], quantity: Math.min(20, next[idx].quantity + qty) };
      return next;
    });
    if (openDrawer) setCartOpen(true);
  };

  const updateCartQty = (slug: string, qty: number) => {
    if (qty <= 0) {
      setCart((prev) => prev.filter((item) => item.slug !== slug));
      return;
    }
    setCart((prev) =>
      prev.map((item) => (item.slug === slug ? { ...item, quantity: Math.min(20, qty) } : item))
    );
  };

  const removeFromCart = (slug: string) => {
    setCart((prev) => prev.filter((item) => item.slug !== slug));
  };

  const placeOrder = (record: OrderRecord) => {
    setOrders((prev) => [record, ...prev]);
    setCart([]);
  };

  const addCustomRequest = (record: CustomRequestRecord) => {
    setCustomRequests((prev) => [record, ...prev]);
  };

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const isAdminView = route.name === 'studio-owner';

  return (
    <div className="min-h-screen flex flex-col bg-[#3F342F] text-[#F3EDE2]">
      <SeoHead route={route} />
      {!isAdminView && (
        <Header
          route={route}
          cartCount={cartCount}
          onNavigate={navigate}
          onOpenCart={() => setCartOpen(true)}
        />
      )}

      <main className="flex-1" id="main-content">
        {route.name === 'home' && <HomePage onNavigate={navigate} />}
        {route.name === 'products' && (
          <ProductsPage
            key={route.section ?? 'all'}
            initialSection={route.section}
            initialSearch={route.search}
            onNavigate={navigate}
          />
        )}
        {route.name === 'product' && (
          <ProductDetailPage
            slug={route.slug}
            onNavigate={navigate}
            onAddToCart={addToCart}
          />
        )}
        {route.name === 'custom-design' && (
          <CustomDesignPage
            key={route.refSlug ?? 'new'}
            refSlug={route.refSlug}
            onNavigate={navigate}
            onSubmitRequest={addCustomRequest}
          />
        )}
        {route.name === 'cart' && (
          <CartPage
            items={cart}
            onUpdateQty={updateCartQty}
            onRemove={removeFromCart}
            onNavigate={navigate}
          />
        )}
        {route.name === 'checkout' && (
          <CheckoutPage
            items={cart}
            onPlaceOrder={placeOrder}
            onNavigate={navigate}
          />
        )}
        {route.name === 'order-confirmation' && (
          <OrderConfirmationPage
            orderRef={route.orderRef}
            order={orders.find((o) => o.orderRef === route.orderRef)}
            onNavigate={navigate}
          />
        )}
        {route.name === 'order-tracking' && (
          <OrderTrackingPage
            orders={orders}
            initialRef={route.orderRef}
          />
        )}
        {route.name === 'contact' && <ContactPage />}
        {route.name === 'size-guide' && <SizeGuidePage onNavigate={navigate} />}
        {route.name === 'shipping' && <ShippingPage />}
        {route.name === 'returns' && <ReturnsPage />}
        {route.name === 'privacy' && <PrivacyPage />}
        {route.name === 'terms' && <TermsPage />}
        {route.name === 'studio-owner' && (
          <AdminPage
            onNavigate={navigate}
            onCatalogUpdated={refreshCatalog}
          />
        )}
      </main>

      {!isAdminView && <Footer onNavigate={navigate} />}

      {!isAdminView && (
        <CartDrawer
          open={cartOpen}
          items={cart}
          onClose={() => setCartOpen(false)}
          onUpdateQty={updateCartQty}
          onRemove={removeFromCart}
          onNavigate={navigate}
        />
      )}

      {!isAdminView && <SupportWidget />}
    </div>
  );
}

export default function App() {
  return (
    <I18nProvider>
      <CatalogProvider>
        <AppShell />
      </CatalogProvider>
    </I18nProvider>
  );
}
