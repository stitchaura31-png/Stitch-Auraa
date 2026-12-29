import { useState } from 'react';
import type { Product } from '../types';

interface ProductImageProps {
  src: string;
  alt: string;
  className?: string;
  eager?: boolean;
}

/**
 * Resilient product photograph with subtle fallback frame if an asset ever fails to load.
 */
export function ProductImage({ src, alt, className = '', eager = false }: ProductImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#2C231F] text-[#C9BFAF] p-6 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <img
          src="/assets/catalog/logo/sa-mark.png"
          alt="Stitch Auraa"
          className="h-12 w-12 opacity-60 mb-3 object-contain"
        />
        <span className="text-xs tracking-wide">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`object-contain select-none ${className}`}
    />
  );
}

export function getProductAlt(product: Product): string {
  return product.code
    ? `${product.name} (${product.code}) — ${product.note}`
    : `${product.name} — ${product.note}`;
}
