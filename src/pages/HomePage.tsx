import { ArrowRight } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { getProductAlt, ProductImage } from '../components/ProductImage';
import { TiltFrame } from '../components/TiltFrame';
import { useCatalog } from '../context/CatalogContext';
import { useI18n } from '../context/I18nContext';
import type { PageRoute } from '../types';

interface HomePageProps {
  onNavigate: (route: PageRoute) => void;
}

export function HomePage({ onNavigate }: HomePageProps) {
  const { sections, homeContent, getProductBySlug, getProductsBySection } = useCatalog();
  const { t } = useI18n();
  const heroRowA = ['p31', 'p06', 's15-arhmihail', 'shroud-handcrafted', 'p04', 'a01']
    .map((slug) => getProductBySlug(slug))
    .filter((p): p is NonNullable<typeof p> => p !== undefined);
  const heroRowB = ['d05', 'p10', 's10-sfgh', 'e102', 'b157', 'a04']
    .map((slug) => getProductBySlug(slug))
    .filter((p): p is NonNullable<typeof p> => p !== undefined);
  const highlights = ['p06', 'd05', 'shroud-handcrafted', 's15-arhmihail']
    .map((slug) => getProductBySlug(slug))
    .filter((p): p is NonNullable<typeof p> => p !== undefined);

  return (
    <div className="animate-page-settle">
      {/* 1. Hero with visible, calm moving backdrop of real catalog vestments */}
      <section className="relative overflow-hidden border-b border-[#D2AD5C]/20 bg-[#2C231F] catalog-weave-bg">
        {/* Moving two-row showcase of real Stitch Auraa catalog products */}
        <div
          className="pointer-events-none select-none absolute inset-0 flex flex-col justify-between py-6 overflow-hidden"
          aria-hidden="true"
        >
          {/* Top drifting row */}
          <div className="flex w-max items-center gap-8 sm:gap-12 animate-hero-stream-left opacity-40">
            {[...heroRowA, ...heroRowA].map((item, idx) => (
              <div
                key={`row-a-${item.slug}-${idx}`}
                className="flex h-44 w-36 sm:h-56 sm:w-48 shrink-0 items-center justify-center rounded-sm border border-[#D2AD5C]/15 bg-[#3F342F]/55 p-3"
              >
                <img
                  src={item.images[0]}
                  alt=""
                  loading="eager"
                  className="h-full w-full object-contain drop-shadow-[0_12px_20px_rgba(0,0,0,0.45)]"
                />
              </div>
            ))}
          </div>

          {/* Bottom drifting row (opposite direction) */}
          <div className="flex w-max items-center gap-8 sm:gap-12 animate-hero-stream-right opacity-35">
            {[...heroRowB, ...heroRowB].map((item, idx) => (
              <div
                key={`row-b-${item.slug}-${idx}`}
                className="flex h-44 w-36 sm:h-56 sm:w-48 shrink-0 items-center justify-center rounded-sm border border-[#D2AD5C]/15 bg-[#3F342F]/50 p-3"
              >
                <img
                  src={item.images[0]}
                  alt=""
                  loading="eager"
                  className="h-full w-full object-contain drop-shadow-[0_12px_20px_rgba(0,0,0,0.45)]"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Targeted scrim: keeps headline crisp while letting moving garments shine clearly */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 68% 85% at 24% 50%, rgba(34,26,22,0.88) 0%, rgba(44,35,31,0.58) 58%, rgba(44,35,31,0.28) 100%)',
          }}
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#3F342F] to-transparent"
          aria-hidden="true"
        />

        <div className="relative z-10 mx-auto max-w-7xl px-4 pt-12 pb-16 sm:px-6 sm:pt-16 sm:pb-20 lg:px-8 lg:pt-20 lg:pb-24">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-10">
            <div className="lg:col-span-6 space-y-6">
              <p className="text-xs sm:text-sm tracking-[0.14em] text-[#D2AD5C]">
                {homeContent.heroKicker}
              </p>
              <h1 className="font-serif text-4xl font-medium leading-[1.08] text-[#F3EDE2] sm:text-5xl lg:text-[3.75rem]">
                {homeContent.heroTitle}
              </h1>
              <p className="max-w-xl text-base sm:text-lg leading-relaxed text-[#E3DACB]">
                {homeContent.heroLead}
              </p>
              <div className="flex flex-wrap items-center gap-5 pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate({ name: 'products' })}
                  className="press-effect inline-flex min-h-[48px] items-center gap-2.5 bg-[#D2AD5C] px-7 py-3 text-sm font-semibold text-[#2C231F] hover:bg-[#DFBF75] cursor-pointer"
                >
                  <span>{t('exploreVestments')}</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate({ name: 'custom-design' })}
                  className="press-effect inline-flex min-h-[44px] items-center border-b border-[#D2AD5C]/50 pb-1 text-sm font-medium text-[#F3EDE2] hover:border-[#D2AD5C] hover:text-[#D2AD5C] cursor-pointer"
                >
                  {t('askCustomDesign')}
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-4 text-xs sm:text-sm text-[#C9BFAF]">
                <span>{t('perkShipping')}</span>
                <span aria-hidden="true">·</span>
                <span>{t('perkCurrency')}</span>
                <span aria-hidden="true">·</span>
                <span>{t('perkBespoke')}</span>
              </div>
            </div>

            <div className="lg:col-span-6 flex items-center justify-center py-6 lg:py-0">
              <TiltFrame
                maxTilt={8}
                className="relative flex items-center justify-center w-[280px] h-[280px] sm:w-[360px] sm:h-[360px] lg:w-[420px] lg:h-[420px]"
              >
                {/* Soft breathing golden aura behind logo */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-6 rounded-full animate-logo-glow"
                  style={{
                    background:
                      'radial-gradient(circle, rgba(210,173,92,0.28) 0%, rgba(210,173,92,0.08) 46%, rgba(44,35,31,0) 74%)',
                  }}
                />

                {/* Outer slowly rotating embroidery stitch ring */}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 400 400"
                  className="pointer-events-none absolute inset-0 h-full w-full text-[#D2AD5C]/45 animate-logo-ring-spin"
                >
                  <circle
                    cx="200"
                    cy="200"
                    r="186"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.2"
                    strokeDasharray="6 10"
                  />
                  <circle cx="200" cy="14" r="3.5" fill="currentColor" />
                  <circle cx="200" cy="386" r="3.5" fill="currentColor" />
                  <circle cx="14" cy="200" r="2.5" fill="currentColor" opacity="0.7" />
                  <circle cx="386" cy="200" r="2.5" fill="currentColor" opacity="0.7" />
                </svg>

                {/* Inner counter-rotating fine compass ring */}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 400 400"
                  className="pointer-events-none absolute inset-6 h-[calc(100%-3rem)] w-[calc(100%-3rem)] text-[#D2AD5C]/25 animate-logo-ring-reverse"
                >
                  <circle
                    cx="200"
                    cy="200"
                    r="176"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="0.9"
                    strokeDasharray="2 7"
                  />
                </svg>

                {/* Pure floating company logo — no box or product cover */}
                <div className="relative z-10 flex items-center justify-center p-6 animate-hero-logo-float">
                  <img
                    src="/assets/catalog/logo/sa-logo.png"
                    alt="Stitch Auraa logo"
                    className="w-56 sm:w-72 lg:w-80 h-auto object-contain drop-shadow-[0_18px_36px_rgba(0,0,0,0.65)] select-none"
                    draggable={false}
                  />
                </div>
              </TiltFrame>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Varieties */}
      <section className="border-t border-[#D2AD5C]/15 bg-[#2C231F]/45 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between mb-10">
            <div>
              <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#F3EDE2]">
                {t('varietiesHeading')}
              </h2>
              <p className="mt-2 max-w-xl text-sm sm:text-base text-[#C9BFAF]">
                {t('varietiesSub')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate({ name: 'products' })}
              className="press-effect inline-flex items-center gap-2 text-sm font-medium text-[#D2AD5C] hover:text-[#DFBF75] cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>{t('viewFullCatalog')}</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.7} />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {sections.map((sec) => {
              const featured = getProductBySlug(sec.featuredSlug) ?? getProductsBySection(sec.slug)[0];
              const count = getProductsBySection(sec.slug).length;
              return (
                <button
                  key={sec.slug}
                  type="button"
                  onClick={() => onNavigate({ name: 'products', section: sec.slug })}
                  className="press-effect group flex flex-col text-left cursor-pointer"
                >
                  <TiltFrame
                    maxTilt={4}
                    className="aspect-[4/4.5] w-full border border-[#D2AD5C]/15 bg-[#2C231F] p-4 transition-colors duration-200 group-hover:border-[#D2AD5C]/45"
                  >
                    {featured && (
                      <ProductImage
                        src={featured.images[0]}
                        alt={`${sec.name} — ${featured.name}`}
                        className="h-full w-full transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    )}
                  </TiltFrame>
                  <div className="pt-3 flex items-baseline justify-between gap-2">
                    <h3 className="font-serif text-xl font-medium text-[#F3EDE2] group-hover:text-[#D2AD5C] transition-colors">
                      {sec.name}
                    </h3>
                    <span className="tnum text-xs text-[#C9BFAF]">{count}</span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#C9BFAF] line-clamp-2">
                    {sec.description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. Mission, Goal & About Us */}
      <section className="relative overflow-hidden border-t border-[#D2AD5C]/15 catalog-weave-bg">
        <img
          src="/assets/catalog/logo/sa-mark.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute right-6 top-1/2 -translate-y-1/2 w-64 sm:w-80 opacity-[0.08] object-contain"
        />
        <div className="relative z-10 mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-3 md:gap-12">
            <div className="space-y-3">
              <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#D2AD5C]">{homeContent.missionTitle}</h2>
              <p className="text-sm sm:text-base leading-relaxed text-[#F3EDE2]/90">
                {homeContent.missionBody}
              </p>
            </div>
            <div className="space-y-3">
              <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#D2AD5C]">{homeContent.goalTitle}</h2>
              <p className="text-sm sm:text-base leading-relaxed text-[#F3EDE2]/90">
                {homeContent.goalBody}
              </p>
            </div>
            <div className="space-y-3">
              <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#D2AD5C]">{homeContent.aboutTitle}</h2>
              <p className="text-sm sm:text-base leading-relaxed text-[#F3EDE2]/90">
                {homeContent.aboutBody}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Featured Catalog Pieces */}
      <section className="border-t border-[#D2AD5C]/15 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between mb-10">
            <div>
              <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#F3EDE2]">
                {t('selectedPiecesHeading')}
              </h2>
              <p className="mt-2 text-sm sm:text-base text-[#C9BFAF]">
                {t('selectedPiecesSub')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate({ name: 'products' })}
              className="press-effect inline-flex min-h-[40px] items-center gap-2 border border-[#D2AD5C]/40 px-5 py-2 text-sm font-medium text-[#F3EDE2] hover:border-[#D2AD5C] hover:text-[#D2AD5C] cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>{t('browseFullCatalog')}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-4">
            {highlights.map((product) => (
              <ProductCard
                key={product.slug}
                product={product}
                onSelect={(slug) => onNavigate({ name: 'product', slug })}
              />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
