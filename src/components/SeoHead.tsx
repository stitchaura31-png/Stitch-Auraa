import { useEffect } from 'react';
import { useCatalog } from '../context/CatalogContext';
import { useI18n } from '../context/I18nContext';
import type { PageRoute } from '../types';

interface SeoHeadProps {
  route: PageRoute;
}

const DEFAULT_TITLE = 'Stitch Auraa — Embroidered Orthodox Church Vestments';
const DEFAULT_DESC =
  'Embroidered Orthodox church vestments, holy shrouds, stoles, altar boy vestments, epigonatia, and liturgical flags crafted to order. Prices in Euro.';

function upsertMeta(selector: string, attrs: Record<string, string>, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    for (const [k, v] of Object.entries(attrs)) {
      el.setAttribute(k, v);
    }
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertLink(id: string, rel: string, href: string, extra?: Record<string, string>) {
  let el = document.head.querySelector<HTMLLinkElement>(`link[data-seo-id="${id}"]`);
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('data-seo-id', id);
    el.setAttribute('rel', rel);
    if (extra) {
      for (const [k, v] of Object.entries(extra)) el.setAttribute(k, v);
    }
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

export function SeoHead({ route }: SeoHeadProps) {
  const { sections, getProductBySlug } = useCatalog();
  const { locales } = useI18n();

  useEffect(() => {
    const origin = window.location.origin;
    let title = DEFAULT_TITLE;
    let description = DEFAULT_DESC;
    let ogImage = `${origin}/assets/catalog/logo/sa-logo.png`;
    let robots = 'index, follow';
    let productLd: Record<string, unknown> | null = null;

    switch (route.name) {
      case 'home':
        title = DEFAULT_TITLE;
        description = DEFAULT_DESC;
        break;
      case 'products': {
        const sec = route.section ? sections.find((s) => s.slug === route.section) : undefined;
        title = sec
          ? `${sec.name} — Stitch Auraa`
          : 'Vestments Catalog — Stitch Auraa';
        description = sec
          ? `${sec.description} Browse catalog designs and Euro pricing from Stitch Auraa.`
          : 'Browse embroidered Orthodox vestments, holy shrouds, stoles, epigonatia, and processional flags priced in Euro.';
        break;
      }
      case 'product': {
        const p = getProductBySlug(route.slug);
        if (p) {
          title = `${p.name}${p.code ? ` (${p.code})` : ''} — Stitch Auraa`;
          description = p.note
            ? `${p.note.slice(0, 140)} Priced in Euro at Stitch Auraa.`
            : `${p.name}${p.code ? `, code ${p.code}` : ''}, embroidered liturgical item from Stitch Auraa.`;
          if (p.images[0]) {
            ogImage = p.images[0].startsWith('http') ? p.images[0] : `${origin}${p.images[0]}`;
          }
          const unitPrice =
            p.priceEur === null
              ? undefined
              : p.discountPercent && p.discountPercent > 0
                ? Number((p.priceEur * (1 - p.discountPercent / 100)).toFixed(2))
                : p.priceEur;
          productLd = {
            '@context': 'https://schema.org',
            '@type': 'Product',
            name: p.name,
            ...(p.code ? { sku: p.code } : {}),
            image: p.images.map((img) => (img.startsWith('http') ? img : `${origin}${img}`)),
            description,
            brand: { '@type': 'Brand', name: 'Stitch Auraa' },
            ...(unitPrice !== undefined
              ? {
                  offers: {
                    '@type': 'Offer',
                    priceCurrency: 'EUR',
                    price: unitPrice.toFixed(2),
                    availability: p.inStock
                      ? 'https://schema.org/InStock'
                      : 'https://schema.org/OutOfStock',
                    url: `${origin}/#/product/${encodeURIComponent(p.slug)}`,
                  },
                }
              : {}),
          };
        }
        break;
      }
      case 'custom-design':
        title = 'Custom Design Commission — Stitch Auraa';
        description = 'Request bespoke embroidered Orthodox vestments with your garment, fabric, colours, measurements, and reference photo.';
        break;
      case 'size-guide':
        title = 'Vestment Size Guide — Stitch Auraa';
        description = 'Standard measurement guide in centimetres for Orthodox vestments and instructions for bespoke tailoring.';
        break;
      case 'contact':
        title = 'Contact Stitch Auraa';
        description = 'Contact Stitch Auraa by email (stitchaura31@gmail.com), phone, or WhatsApp (+92 3336 343580) for international orders.';
        break;
      case 'shipping':
        title = 'International Shipping — Stitch Auraa';
        description = 'How international dispatch, shipping quotes, and destination customs work for Stitch Auraa orders.';
        break;
      case 'returns':
        title = 'Returns & Exchanges — Stitch Auraa';
        description = 'Policy for damaged, incorrect, and custom-embroidered items ordered from Stitch Auraa.';
        break;
      case 'privacy':
        title = 'Privacy Policy — Stitch Auraa';
        description = 'How Stitch Auraa collects, uses, and safeguards customer order and custom request information.';
        break;
      case 'terms':
        title = 'Terms of Service — Stitch Auraa';
        description = 'Terms governing catalog orders, Euro pricing, bank transfer requests, and bespoke embroidery commissions.';
        break;
      case 'order-tracking':
        title = 'Order Tracking — Stitch Auraa';
        description = 'Check the current status of your Stitch Auraa order using your SA reference number.';
        robots = 'noindex, nofollow';
        break;
      case 'cart':
        title = 'Cart — Stitch Auraa';
        robots = 'noindex, nofollow';
        break;
      case 'checkout':
        title = 'Checkout — Stitch Auraa';
        robots = 'noindex, nofollow';
        break;
      case 'order-confirmation':
        title = 'Order Confirmation — Stitch Auraa';
        robots = 'noindex, nofollow';
        break;
      case 'studio-owner':
        title = 'Stitch Auraa';
        robots = 'noindex, nofollow';
        break;
    }

    document.title = title;
    upsertMeta('meta[name="description"]', { name: 'description' }, description);
    upsertMeta('meta[name="robots"]', { name: 'robots' }, robots);
    upsertMeta('meta[property="og:title"]', { property: 'og:title' }, title);
    upsertMeta('meta[property="og:description"]', { property: 'og:description' }, description);
    upsertMeta('meta[property="og:image"]', { property: 'og:image' }, ogImage);
    upsertMeta('meta[property="og:url"]', { property: 'og:url' }, window.location.href);
    upsertMeta('meta[name="twitter:title"]', { name: 'twitter:title' }, title);
    upsertMeta('meta[name="twitter:description"]', { name: 'twitter:description' }, description);
    upsertMeta('meta[name="twitter:image"]', { name: 'twitter:image' }, ogImage);

    // Canonical URL
    upsertLink('canonical', 'canonical', `${origin}/`);

    // hreflang alternates for supported languages (only on indexable pages)
    if (robots.startsWith('index')) {
      for (const loc of locales) {
        upsertLink(`hreflang-${loc.code}`, 'alternate', `${origin}/?lang=${encodeURIComponent(loc.code)}`, {
          hreflang: loc.code,
        });
      }
      upsertLink('hreflang-default', 'alternate', `${origin}/`, { hreflang: 'x-default' });
    }

    // Dynamic Product JSON-LD structured data
    const existingLd = document.head.querySelector<HTMLScriptElement>('script[data-seo-id="product-ld"]');
    if (productLd) {
      const script = existingLd ?? document.createElement('script');
      script.type = 'application/ld+json';
      script.setAttribute('data-seo-id', 'product-ld');
      script.textContent = JSON.stringify(productLd);
      if (!existingLd) document.head.appendChild(script);
    } else if (existingLd) {
      existingLd.remove();
    }
  }, [route, sections, getProductBySlug, locales]);

  return null;
}
