import { useEffect, useState } from 'react';
import { ArrowLeft, Check, Minus, Plus } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { getProductAlt, ProductImage } from '../components/ProductImage';
import { useCatalog } from '../context/CatalogContext';
import { formatEur, getEffectivePrice } from '../data/catalog';
import type { PageRoute } from '../types';

interface ProductDetailPageProps {
  slug: string;
  onNavigate: (route: PageRoute) => void;
  onAddToCart: (slug: string, qty: number, openDrawer?: boolean) => void;
}

export function ProductDetailPage({ slug, onNavigate, onAddToCart }: ProductDetailPageProps) {
  const { getProductBySlug, getProductsBySection, getSectionBySlug } = useCatalog();
  const product = getProductBySlug(slug);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [addedFeedback, setAddedFeedback] = useState(false);

  useEffect(() => {
    setSelectedIdx(0);
    setQuantity(1);
    setAddedFeedback(false);
  }, [slug]);

  if (!product) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-20 text-center">
        <h1 className="font-serif text-3xl text-[#F3EDE2]">Product not found</h1>
        <p className="mt-3 text-sm text-[#C9BFAF]">The requested item is not in the catalog.</p>
        <button
          type="button"
          onClick={() => onNavigate({ name: 'products' })}
          className="press-effect mt-6 bg-[#D2AD5C] px-6 py-3 text-sm font-semibold text-[#2C231F] cursor-pointer"
        >
          Back to catalog
        </button>
      </div>
    );
  }

  const section = getSectionBySlug(product.section);
  const effectivePrice = getEffectivePrice(product);
  const hasDiscount = Boolean(product.discountPercent && product.discountPercent > 0 && product.priceEur !== null);
  const activeImage = product.images[selectedIdx] ?? product.images[0];
  const related = getProductsBySection(product.section)
    .filter((p) => p.slug !== product.slug)
    .slice(0, 3);

  const handleAdd = () => {
    onAddToCart(product.slug, quantity, true);
    setAddedFeedback(true);
    window.setTimeout(() => setAddedFeedback(false), 1800);
  };

  const handleBuyNow = () => {
    onAddToCart(product.slug, quantity, false);
    onNavigate({ name: 'checkout' });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8 animate-page-settle">
      {/* Breadcrumb */}
      <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-[#C9BFAF] mb-8">
        <button
          type="button"
          onClick={() => onNavigate({ name: 'products', section: product.section })}
          className="press-effect inline-flex items-center gap-1.5 hover:text-[#D2AD5C] cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.7} />
          <span>{section?.name ?? 'Products'}</span>
        </button>
        <span aria-hidden="true">/</span>
        <span className="text-[#F3EDE2]">{product.code ?? product.name}</span>
      </div>

      {/* Main PDP grid */}
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12 items-start">
        {/* Left: Compact product gallery (no zoom) */}
        <div className="lg:col-span-6 space-y-4">
          <div className="mx-auto w-full max-w-md border border-[#D2AD5C]/20 bg-[#2C231F] p-5 sm:p-7">
            <div className="flex h-[280px] sm:h-[360px] w-full items-center justify-center">
              <ProductImage
                src={activeImage}
                alt={getProductAlt(product)}
                eager
                className="h-full w-full"
              />
            </div>
          </div>

          {product.images.length > 1 && (
            <div className="mx-auto flex w-full max-w-md flex-wrap justify-center gap-3" role="list" aria-label="Product gallery views">
              {product.images.map((img, i) => {
                const active = i === selectedIdx;
                const label = i === 0 ? 'Full view' : `View ${i}`;
                return (
                  <button
                    key={img}
                    type="button"
                    onClick={() => setSelectedIdx(i)}
                    className={`press-effect relative h-16 w-16 sm:h-20 sm:w-20 border bg-[#2C231F] p-1.5 cursor-pointer transition-colors ${
                      active ? 'border-[#D2AD5C]' : 'border-[#D2AD5C]/15 hover:border-[#D2AD5C]/50'
                    }`}
                    aria-label={`${product.name} — ${label}`}
                    aria-pressed={active}
                  >
                    <ProductImage src={img} alt={`${product.name} ${label}`} className="h-full w-full" />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Contiguous purchase module */}
        <div className="lg:col-span-6 lg:sticky lg:top-24 border border-[#D2AD5C]/20 bg-[#2C231F] p-6 sm:p-8 space-y-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#C9BFAF]">
              <span>{section?.name}</span>
              {product.code && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tnum text-[#D2AD5C]">Code {product.code}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span>Catalog p. {product.catalogPage}</span>
            </div>

            <h1 className="mt-2 font-serif text-3xl sm:text-4xl font-medium leading-tight text-[#F3EDE2]">
              {product.name}
            </h1>

            <div className="mt-4 flex items-baseline gap-3 tnum">
              {effectivePrice !== null ? (
                <>
                  <span className="font-serif text-3xl font-medium text-[#D2AD5C]">
                    {formatEur(effectivePrice)}
                  </span>
                  {hasDiscount && (
                    <>
                      <span className="text-base text-[#C9BFAF] line-through">
                        {formatEur(product.priceEur)}
                      </span>
                      <span className="text-xs text-[#D2AD5C]">-{product.discountPercent}%</span>
                    </>
                  )}
                </>
              ) : (
                <span className="font-serif text-2xl text-[#C9BFAF]">Out of Stock — Price on request</span>
              )}
            </div>
          </div>

          <div className="border-y border-[#D2AD5C]/15 py-4 space-y-2.5 text-sm">
            <div className="flex items-baseline justify-between gap-4">
              <span className="text-[#C9BFAF]">Availability</span>
              <span className={product.inStock ? 'text-[#F3EDE2]' : 'text-[#C9BFAF]'}>
                {product.inStock ? 'In Stock (made/prepared to order)' : 'Out of Stock in catalog'}
              </span>
            </div>
            {product.code && (
              <div className="flex items-baseline justify-between gap-4">
                <span className="text-[#C9BFAF]">Catalog code</span>
                <span className="tnum text-[#F3EDE2]">{product.code}</span>
              </div>
            )}
            {product.dimensions && (
              <div className="flex items-baseline justify-between gap-4">
                <span className="text-[#C9BFAF]">Dimensions</span>
                <span className="tnum text-right text-[#F3EDE2]">{product.dimensions}</span>
              </div>
            )}
            <p className="pt-2 text-sm leading-relaxed text-[#C9BFAF]">{product.note}</p>
          </div>

          {product.inStock && effectivePrice !== null ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <span className="text-sm text-[#C9BFAF]">Quantity</span>
                <div className="inline-flex items-center border border-[#D2AD5C]/30">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="press-effect flex h-10 w-10 items-center justify-center text-[#F3EDE2] hover:bg-[#3F342F] cursor-pointer"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="tnum w-10 text-center text-sm font-medium">{quantity}</span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                    className="press-effect flex h-10 w-10 items-center justify-center text-[#F3EDE2] hover:bg-[#3F342F] cursor-pointer"
                    aria-label="Increase quantity"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={handleAdd}
                  className="press-effect inline-flex min-h-[46px] items-center justify-center gap-2 border border-[#D2AD5C]/50 bg-[#3F342F] px-5 py-3 text-sm font-medium text-[#F3EDE2] hover:border-[#D2AD5C] hover:bg-[#493C36] cursor-pointer"
                >
                  {addedFeedback ? (
                    <>
                      <Check className="h-4 w-4 text-[#D2AD5C]" strokeWidth={2} />
                      <span>Added to cart</span>
                    </>
                  ) : (
                    <span>Add to cart</span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleBuyNow}
                  className="press-effect inline-flex min-h-[46px] items-center justify-center bg-[#D2AD5C] px-5 py-3 text-sm font-semibold text-[#2C231F] hover:bg-[#DFBF75] cursor-pointer"
                >
                  Buy now
                </button>
              </div>
            </div>
          ) : (
            <p className="text-sm text-[#C9BFAF]">
              This design is currently marked Out of Stock in the catalog. You can request a custom remake or ask about fabric availability below.
            </p>
          )}

          <button
            type="button"
            onClick={() => onNavigate({ name: 'custom-design', refSlug: product.slug })}
            className="press-effect flex w-full min-h-[44px] items-center justify-center border border-[#D2AD5C]/25 px-4 py-2.5 text-sm text-[#D2AD5C] hover:border-[#D2AD5C] hover:text-[#DFBF75] cursor-pointer"
          >
            Ask for a custom design
          </button>

          <p className="text-xs leading-relaxed text-[#C9BFAF]">
            Orders are confirmed directly via bank transfer request after verifying measurements and international shipping costs.
          </p>
        </div>
      </div>

      {/* Related products */}
      {related.length > 0 && (
        <section className="mt-20 border-t border-[#D2AD5C]/15 pt-14">
          <div className="flex items-end justify-between mb-8">
            <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#F3EDE2]">
              More from {section?.name}
            </h2>
            <button
              type="button"
              onClick={() => onNavigate({ name: 'products', section: product.section })}
              className="text-sm text-[#D2AD5C] hover:underline cursor-pointer"
            >
              View all
            </button>
          </div>
          <div className="grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((item) => (
              <ProductCard
                key={item.slug}
                product={item}
                onSelect={(nextSlug) => onNavigate({ name: 'product', slug: nextSlug })}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
