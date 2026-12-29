import { useCatalog } from '../context/CatalogContext';
import { formatEur, getEffectivePrice } from '../data/catalog';
import type { Product } from '../types';
import { getProductAlt, ProductImage } from './ProductImage';
import { TiltFrame } from './TiltFrame';

interface ProductCardProps {
  product: Product;
  onSelect: (slug: string) => void;
}

export function ProductCard({ product, onSelect }: ProductCardProps) {
  const { getSectionBySlug } = useCatalog();
  const section = getSectionBySlug(product.section);
  const effectivePrice = getEffectivePrice(product);
  const hasDiscount = Boolean(product.discountPercent && product.discountPercent > 0 && product.priceEur !== null);

  return (
    <article className="group flex flex-col h-full">
      <button
        type="button"
        onClick={() => onSelect(product.slug)}
        className="press-effect flex flex-col h-full text-left cursor-pointer focus-visible:outline-[#D2AD5C]"
      >
        <TiltFrame
          maxTilt={4.5}
          className="relative aspect-[4/5] w-full overflow-hidden border border-[#D2AD5C]/15 bg-[#2C231F] p-4 sm:p-5 transition-colors duration-200 group-hover:border-[#D2AD5C]/45"
        >
          <div className="flex h-full w-full items-center justify-center">
            <ProductImage
              src={product.images[0]}
              alt={getProductAlt(product)}
              className="h-full w-full max-h-[340px] transition-transform duration-300 ease-out group-hover:scale-[1.03]"
            />
          </div>
        </TiltFrame>

        <div className="flex flex-1 flex-col pt-3.5">
          <div className="flex items-center gap-2 text-xs text-[#C9BFAF]">
            <span>{section?.shortName ?? product.section}</span>
            {product.code && (
              <>
                <span aria-hidden="true">·</span>
                <span className="tnum tracking-wide text-[#D2AD5C]/90">{product.code}</span>
              </>
            )}
            {!product.inStock && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#C9BFAF]">Out of Stock</span>
              </>
            )}
          </div>

          <h3 className="mt-1 font-serif text-xl font-medium leading-snug text-[#F3EDE2] group-hover:text-[#D2AD5C] transition-colors">
            {product.name}
          </h3>

          <div className="mt-auto pt-2 flex items-baseline gap-2.5 tnum">
            {effectivePrice !== null ? (
              <>
                <span className="text-sm sm:text-base font-medium text-[#D2AD5C]">
                  {formatEur(effectivePrice)}
                </span>
                {hasDiscount && (
                  <span className="text-xs text-[#C9BFAF] line-through">
                    {formatEur(product.priceEur)}
                  </span>
                )}
              </>
            ) : (
              <span className="text-sm text-[#C9BFAF]">Custom inquiry</span>
            )}
          </div>
        </div>
      </button>
    </article>
  );
}
