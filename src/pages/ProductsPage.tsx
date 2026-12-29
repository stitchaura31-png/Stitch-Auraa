import { useMemo, useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { CategoryIcon } from '../components/BrandIcons';
import { ProductCard } from '../components/ProductCard';
import { useCatalog } from '../context/CatalogContext';
import { getEffectivePrice } from '../data/catalog';
import type { PageRoute, SectionSlug } from '../types';

interface ProductsPageProps {
  initialSection?: SectionSlug;
  initialSearch?: string;
  onNavigate: (route: PageRoute) => void;
}

type PriceFilter = 'all' | 'under-250' | '250-500' | '500-750' | '750-plus';
type StockFilter = 'all' | 'in-stock' | 'out-of-stock';
type SortOption = 'catalog' | 'price-asc' | 'price-desc';

export function ProductsPage({ initialSection, initialSearch = '', onNavigate }: ProductsPageProps) {
  const { sections, products, getProductsBySection, getSectionBySlug } = useCatalog();
  const [activeSection, setActiveSection] = useState<SectionSlug | 'all'>(initialSection ?? 'all');
  const [search, setSearch] = useState(initialSearch);
  const [priceFilter, setPriceFilter] = useState<PriceFilter>('all');
  const [stockFilter, setStockFilter] = useState<StockFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('catalog');
  const [showFiltersMobile, setShowFiltersMobile] = useState(false);

  const selectedSectionInfo = activeSection === 'all' ? undefined : getSectionBySlug(activeSection);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = activeSection === 'all' ? [...products] : getProductsBySection(activeSection);

    if (q) {
      list = list.filter((p) => {
        const hay = [p.name, p.code ?? '', p.dimensions ?? '', p.note, p.section].join(' ').toLowerCase();
        return hay.includes(q);
      });
    }

    if (stockFilter === 'in-stock') {
      list = list.filter((p) => p.inStock);
    } else if (stockFilter === 'out-of-stock') {
      list = list.filter((p) => !p.inStock);
    }

    if (priceFilter !== 'all') {
      list = list.filter((p) => {
        const price = getEffectivePrice(p);
        if (price === null) return false;
        if (priceFilter === 'under-250') return price < 250;
        if (priceFilter === '250-500') return price >= 250 && price <= 500;
        if (priceFilter === '500-750') return price > 500 && price <= 750;
        if (priceFilter === '750-plus') return price > 750;
        return true;
      });
    }

    if (sortBy === 'price-asc') {
      list.sort((a, b) => (getEffectivePrice(a) ?? Number.POSITIVE_INFINITY) - (getEffectivePrice(b) ?? Number.POSITIVE_INFINITY));
    } else if (sortBy === 'price-desc') {
      list.sort((a, b) => (getEffectivePrice(b) ?? -1) - (getEffectivePrice(a) ?? -1));
    }

    return list;
  }, [activeSection, products, getProductsBySection, search, priceFilter, stockFilter, sortBy]);

  const hasActiveFilters = search.trim() !== '' || priceFilter !== 'all' || stockFilter !== 'all' || sortBy !== 'catalog';

  const resetFilters = () => {
    setSearch('');
    setPriceFilter('all');
    setStockFilter('all');
    setSortBy('catalog');
  };

  const handleSectionSelect = (sec: SectionSlug | 'all') => {
    setActiveSection(sec);
    onNavigate(sec === 'all' ? { name: 'products' } : { name: 'products', section: sec });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8 animate-page-settle">
      <div className="border-b border-[#D2AD5C]/20 pb-8">
        <p className="text-xs tracking-[0.14em] text-[#D2AD5C]">Catalog</p>
        <h1 className="mt-2 font-serif text-3xl sm:text-5xl font-medium text-[#F3EDE2]">
          {selectedSectionInfo ? selectedSectionInfo.name : 'All Vestments & Liturgical Pieces'}
        </h1>
        <p className="mt-3 max-w-2xl text-sm sm:text-base text-[#C9BFAF]">
          {selectedSectionInfo
            ? selectedSectionInfo.description
            : 'Browse every item photographed in the Stitch Auraa catalog. All prices are shown in Euro (EUR).'}
        </p>
      </div>

      {/* Section tabs */}
      <div
        className="no-scrollbar flex items-center gap-2 overflow-x-auto border-b border-[#D2AD5C]/15 py-4"
        role="tablist"
        aria-label="Product sections"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeSection === 'all'}
          onClick={() => handleSectionSelect('all')}
          className={`press-effect inline-flex items-center gap-2 min-h-[40px] px-4 py-1.5 text-sm whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
            activeSection === 'all'
              ? 'border-[#D2AD5C] bg-[#D2AD5C] text-[#2C231F] font-semibold'
              : 'border-[#D2AD5C]/25 bg-[#2C231F] text-[#C9BFAF] hover:border-[#D2AD5C]/60 hover:text-[#F3EDE2]'
          }`}
        >
          <CategoryIcon
            slug="all"
            className={`h-[17px] w-[17px] shrink-0 ${activeSection === 'all' ? 'text-[#2C231F]' : 'text-[#D2AD5C]'}`}
          />
          <span>All</span>
          <span className="tnum opacity-80">({products.length})</span>
        </button>
        {sections.map((sec) => {
          const isSelected = activeSection === sec.slug;
          const cnt = getProductsBySection(sec.slug).length;
          return (
            <button
              key={sec.slug}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => handleSectionSelect(sec.slug)}
              className={`press-effect inline-flex items-center gap-2 min-h-[40px] px-4 py-1.5 text-sm whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                isSelected
                  ? 'border-[#D2AD5C] bg-[#D2AD5C] text-[#2C231F] font-semibold'
                  : 'border-[#D2AD5C]/25 bg-[#2C231F] text-[#C9BFAF] hover:border-[#D2AD5C]/60 hover:text-[#F3EDE2]'
              }`}
            >
              <CategoryIcon
                slug={sec.slug}
                className={`h-[17px] w-[17px] shrink-0 ${isSelected ? 'text-[#2C231F]' : 'text-[#D2AD5C]'}`}
              />
              <span>{sec.name}</span>
              <span className="tnum opacity-80">({cnt})</span>
            </button>
          );
        })}
      </div>

      {/* Search & filters bar */}
      <div className="py-6 space-y-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#C9BFAF]"
              strokeWidth={1.7}
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by code (e.g. P31, A04, E184) or keyword"
              aria-label="Search products"
              className="min-h-[42px] w-full border border-[#D2AD5C]/25 bg-[#2C231F] pl-10 pr-9 py-2 text-sm text-[#F3EDE2] placeholder:text-[#C9BFAF]/60 focus:border-[#D2AD5C] focus:outline-none"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#C9BFAF] hover:text-[#F3EDE2] cursor-pointer"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-3 md:hidden">
            <button
              type="button"
              onClick={() => setShowFiltersMobile((v) => !v)}
              className="press-effect inline-flex min-h-[42px] items-center gap-2 border border-[#D2AD5C]/30 bg-[#2C231F] px-4 text-sm text-[#F3EDE2] cursor-pointer"
            >
              <SlidersHorizontal className="h-4 w-4 text-[#D2AD5C]" strokeWidth={1.6} />
              <span>Filters</span>
            </button>
            <span className="text-xs text-[#C9BFAF] tnum ml-auto">{filteredProducts.length} shown</span>
          </div>

          <div
            className={`${showFiltersMobile ? 'flex' : 'hidden'} md:flex flex-wrap items-center gap-3`}
          >
            <select
              value={priceFilter}
              onChange={(e) => setPriceFilter(e.target.value as PriceFilter)}
              aria-label="Filter by price"
              className="min-h-[42px] border border-[#D2AD5C]/25 bg-[#2C231F] px-3 py-2 text-sm text-[#F3EDE2] focus:border-[#D2AD5C] focus:outline-none cursor-pointer"
            >
              <option value="all">All prices</option>
              <option value="under-250">Under €250</option>
              <option value="250-500">€250 – €500</option>
              <option value="500-750">€500 – €750</option>
              <option value="750-plus">€750+</option>
            </select>

            <select
              value={stockFilter}
              onChange={(e) => setStockFilter(e.target.value as StockFilter)}
              aria-label="Filter by stock status"
              className="min-h-[42px] border border-[#D2AD5C]/25 bg-[#2C231F] px-3 py-2 text-sm text-[#F3EDE2] focus:border-[#D2AD5C] focus:outline-none cursor-pointer"
            >
              <option value="all">All stock statuses</option>
              <option value="in-stock">In Stock</option>
              <option value="out-of-stock">Out of Stock</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Sort products"
              className="min-h-[42px] border border-[#D2AD5C]/25 bg-[#2C231F] px-3 py-2 text-sm text-[#F3EDE2] focus:border-[#D2AD5C] focus:outline-none cursor-pointer"
            >
              <option value="catalog">Catalog order</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="press-effect min-h-[42px] px-3 text-sm text-[#D2AD5C] hover:underline cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        <p className="hidden md:block text-xs text-[#C9BFAF] tnum">
          Showing {filteredProducts.length} of {activeSection === 'all' ? products.length : getProductsBySection(activeSection).length} pieces
        </p>
      </div>

      {/* Product grid */}
      {filteredProducts.length === 0 ? (
        <div className="border border-[#D2AD5C]/15 bg-[#2C231F] px-6 py-16 text-center">
          <p className="font-serif text-2xl text-[#F3EDE2]">No matching pieces found</p>
          <p className="mt-2 text-sm text-[#C9BFAF]">
            Try clearing your search or choosing another section or price range.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="press-effect mt-6 min-h-[42px] bg-[#D2AD5C] px-6 py-2.5 text-sm font-semibold text-[#2C231F] hover:bg-[#DFBF75] cursor-pointer"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-x-7 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {filteredProducts.map((product) => (
            <ProductCard
              key={product.slug}
              product={product}
              onSelect={(slug) => onNavigate({ name: 'product', slug })}
            />
          ))}
        </div>
      )}
    </div>
  );
}
