import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useCatalog } from '../context/CatalogContext';
import { formatEur, getEffectivePrice } from '../data/catalog';
import type { CartItem, PageRoute } from '../types';
import { getProductAlt, ProductImage } from './ProductImage';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  onClose: () => void;
  onUpdateQty: (slug: string, qty: number) => void;
  onRemove: (slug: string) => void;
  onNavigate: (route: PageRoute) => void;
}

export function CartDrawer({ open, items, onClose, onUpdateQty, onRemove, onNavigate }: CartDrawerProps) {
  const { getProductBySlug } = useCatalog();
  if (!open) return null;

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
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Shopping cart">
      <button
        type="button"
        onClick={onClose}
        className="absolute inset-0 bg-[#1B1512]/70 cursor-pointer"
        aria-label="Close cart overlay"
      />
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-[#D2AD5C]/25 bg-[#2C231F] text-[#F3EDE2] animate-page-settle">
        <div className="flex items-center justify-between border-b border-[#D2AD5C]/15 px-6 py-5">
          <h2 className="font-serif text-2xl font-medium">Your Cart</h2>
          <button
            type="button"
            onClick={onClose}
            className="press-effect inline-flex h-10 w-10 items-center justify-center border border-[#D2AD5C]/25 text-[#C9BFAF] hover:border-[#D2AD5C] hover:text-[#F3EDE2] cursor-pointer"
            aria-label="Close cart"
          >
            <X className="h-5 w-5" strokeWidth={1.6} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {resolved.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center py-12">
              <ShoppingBag className="h-10 w-10 text-[#D2AD5C]/50 mb-4" strokeWidth={1.4} />
              <p className="font-serif text-xl text-[#F3EDE2]">Your cart is empty</p>
              <p className="mt-2 max-w-xs text-sm text-[#C9BFAF]">
                Browse vestments, holy shrouds, stoles, and banners to add pieces to your order request.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigate({ name: 'products' });
                }}
                className="press-effect mt-6 px-6 py-3 bg-[#D2AD5C] text-[#2C231F] text-sm font-semibold hover:bg-[#DFBF75] cursor-pointer"
              >
                Explore Vestments
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[#D2AD5C]/15">
              {resolved.map(({ item, product, unit, lineTotal }) => (
                <li key={item.slug} className="flex gap-4 py-4">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onNavigate({ name: 'product', slug: product.slug });
                    }}
                    className="h-24 w-20 shrink-0 border border-[#D2AD5C]/15 bg-[#3F342F] p-2 cursor-pointer"
                  >
                    <ProductImage src={product.images[0]} alt={getProductAlt(product)} className="h-full w-full" />
                  </button>
                  <div className="flex flex-1 flex-col justify-between min-w-0">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-serif text-lg leading-snug text-[#F3EDE2] truncate">
                          {product.name}
                        </h3>
                        <button
                          type="button"
                          onClick={() => onRemove(item.slug)}
                          className="press-effect p-1 text-[#C9BFAF] hover:text-[#D2AD5C] cursor-pointer"
                          aria-label={`Remove ${product.name}`}
                        >
                          <Trash2 className="h-4 w-4" strokeWidth={1.6} />
                        </button>
                      </div>
                      <p className="text-xs text-[#C9BFAF] tnum">
                        {product.code ? `${product.code} · ` : ''}
                        {formatEur(unit)} each
                      </p>
                    </div>
                    <div className="mt-3 flex items-center justify-between">
                      <div className="inline-flex items-center border border-[#D2AD5C]/25">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.slug, item.quantity - 1)}
                          className="press-effect flex h-8 w-8 items-center justify-center text-[#F3EDE2] hover:bg-[#3F342F] cursor-pointer"
                          aria-label={`Decrease quantity of ${product.name}`}
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="tnum w-8 text-center text-sm">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.slug, item.quantity + 1)}
                          className="press-effect flex h-8 w-8 items-center justify-center text-[#F3EDE2] hover:bg-[#3F342F] cursor-pointer"
                          aria-label={`Increase quantity of ${product.name}`}
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <span className="tnum text-sm font-medium text-[#D2AD5C]">{formatEur(lineTotal)}</span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {resolved.length > 0 && (
          <div className="border-t border-[#D2AD5C]/20 bg-[#2C231F] px-6 py-5 space-y-4">
            <div className="flex items-baseline justify-between">
              <span className="text-sm text-[#C9BFAF]">Subtotal (EUR)</span>
              <span className="tnum font-serif text-2xl font-medium text-[#F3EDE2]">{formatEur(subtotal)}</span>
            </div>
            <p className="text-xs text-[#C9BFAF]">
              Shipping is confirmed individually for international orders before bank transfer.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigate({ name: 'cart' });
                }}
                className="press-effect min-h-[44px] border border-[#D2AD5C]/40 px-4 py-2.5 text-sm font-medium text-[#F3EDE2] hover:border-[#D2AD5C] cursor-pointer"
              >
                View Cart
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigate({ name: 'checkout' });
                }}
                className="press-effect min-h-[44px] bg-[#D2AD5C] px-4 py-2.5 text-sm font-semibold text-[#2C231F] hover:bg-[#DFBF75] cursor-pointer"
              >
                Checkout
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
