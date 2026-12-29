import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { PRODUCTS as SEED_PRODUCTS, SECTIONS as SEED_SECTIONS } from '../data/catalog';
import { DEFAULT_HOME_CONTENT, fetchPublicCatalog, type HomeContent } from '../lib/storefrontDb';
import type { CatalogSection, Product, SectionSlug } from '../types';

interface CatalogContextValue {
  sections: CatalogSection[];
  products: Product[];
  homeContent: HomeContent;
  source: 'bundled' | 'firestore';
  refreshCatalog: () => Promise<void>;
  getProductBySlug: (slug: string) => Product | undefined;
  getSectionBySlug: (slug: SectionSlug) => CatalogSection | undefined;
  getProductsBySection: (slug: SectionSlug) => Product[];
}

const CatalogContext = createContext<CatalogContextValue | null>(null);

export function CatalogProvider({ children }: { children: React.ReactNode }) {
  const [sections, setSections] = useState<CatalogSection[]>(SEED_SECTIONS);
  const [products, setProducts] = useState<Product[]>(SEED_PRODUCTS);
  const [homeContent, setHomeContent] = useState<HomeContent>(DEFAULT_HOME_CONTENT);
  const [source, setSource] = useState<'bundled' | 'firestore'>('bundled');

  const refreshCatalog = useCallback(async () => {
    const live = await fetchPublicCatalog();
    if (live.sections && live.sections.length > 0) {
      setSections(live.sections);
    }
    if (live.products && live.products.length > 0) {
      setProducts(live.products);
      setSource('firestore');
    }
    if (live.homeContent) {
      setHomeContent(live.homeContent);
    }
  }, []);

  useEffect(() => {
    void refreshCatalog();
  }, [refreshCatalog]);

  const value = useMemo<CatalogContextValue>(() => ({
    sections,
    products,
    homeContent,
    source,
    refreshCatalog,
    getProductBySlug: (slug: string) => products.find((p) => p.slug === slug),
    getSectionBySlug: (slug: SectionSlug) => sections.find((s) => s.slug === slug),
    getProductsBySection: (slug: SectionSlug) => products.filter((p) => p.section === slug),
  }), [sections, products, homeContent, source, refreshCatalog]);

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export function useCatalog(): CatalogContextValue {
  const ctx = useContext(CatalogContext);
  if (!ctx) throw new Error('useCatalog must be used inside CatalogProvider');
  return ctx;
}
