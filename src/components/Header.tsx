import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { IconAtelierBag, IconLanguagesCrest } from './BrandIcons';
import { useI18n } from '../context/I18nContext';
import type { LocaleCode, TranslationStrings } from '../i18n/translations';
import type { PageRoute } from '../types';

interface HeaderProps {
  route: PageRoute;
  cartCount: number;
  onNavigate: (route: PageRoute) => void;
  onOpenCart: () => void;
}

const NAV_LINKS: { labelKey: keyof TranslationStrings; route: PageRoute; matchNames: PageRoute['name'][] }[] = [
  { labelKey: 'navHome', route: { name: 'home' }, matchNames: ['home'] },
  { labelKey: 'navProducts', route: { name: 'products' }, matchNames: ['products', 'product'] },
  { labelKey: 'navCustomDesign', route: { name: 'custom-design' }, matchNames: ['custom-design'] },
  { labelKey: 'navSizeGuide', route: { name: 'size-guide' }, matchNames: ['size-guide'] },
  { labelKey: 'navContact', route: { name: 'contact' }, matchNames: ['contact'] },
];

export function Header({ route, cartCount, onNavigate, onOpenCart }: HeaderProps) {
  const { locale, setLocale, locales, t } = useI18n();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [route.name]);

  const handleNav = (target: PageRoute) => {
    setMenuOpen(false);
    onNavigate(target);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#2C231F]/95 border-b border-[#D2AD5C]/20">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 lg:gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Brand mark and wordmark */}
        <button
          type="button"
          onClick={() => handleNav({ name: 'home' })}
          className="press-effect flex items-center gap-2.5 whitespace-nowrap shrink-0 text-left focus-visible:outline-[#D2AD5C]"
          aria-label="Stitch Auraa home"
        >
          <img
            src="/assets/catalog/logo/sa-mark.png"
            alt=""
            className="h-9 w-9 object-contain shrink-0"
          />
          <span className="font-serif text-xl sm:text-2xl font-medium tracking-[0.06em] text-[#D2AD5C]">
            Stitch Auraa
          </span>
        </button>

        {/* Zone 2: Single-line navigation links */}
        <nav
          className="hidden md:flex items-center gap-5 lg:gap-7 text-sm font-medium text-[#C9BFAF]"
          aria-label="Primary navigation"
        >
          {NAV_LINKS.map((item) => {
            const active = item.matchNames.includes(route.name);
            return (
              <button
                key={item.labelKey}
                type="button"
                onClick={() => handleNav(item.route)}
                className={`press-effect relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active ? 'text-[#F3EDE2]' : 'text-[#C9BFAF] hover:text-[#F3EDE2]'
                }`}
              >
                {t(item.labelKey)}
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-0 -bottom-0.5 h-px bg-[#D2AD5C] transition-transform duration-200 origin-left ${
                    active ? 'scale-x-100' : 'scale-x-0'
                  }`}
                />
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Language selector + Cart action + Mobile menu trigger */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden sm:inline-flex items-center border border-[#D2AD5C]/30 bg-[#3F342F]/85 px-2.5 min-h-[40px] hover:border-[#D2AD5C] transition-colors">
            <IconLanguagesCrest className="h-4 w-4 text-[#D2AD5C] shrink-0" />
            <select
              value={locale}
              onChange={(e) => setLocale(e.target.value as LocaleCode)}
              aria-label={t('languageLabel')}
              className="bg-transparent ps-2 pe-1 text-xs font-medium text-[#F3EDE2] focus:outline-none cursor-pointer"
            >
              {locales.map((loc) => (
                <option key={loc.code} value={loc.code} className="bg-[#2C231F] text-[#F3EDE2]">
                  {loc.nativeLabel}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={onOpenCart}
            className="press-effect inline-flex items-center gap-2 min-h-[40px] px-3 sm:px-4 py-2 border border-[#D2AD5C]/50 bg-[#3F342F] text-[#F3EDE2] hover:border-[#D2AD5C] hover:bg-[#493C36] text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer"
            aria-label={`${t('cart')}, ${cartCount}`}
          >
            <IconAtelierBag className="h-[18px] w-[18px] text-[#D2AD5C]" />
            <span>{t('cart')}</span>
            <span className="tnum text-[#D2AD5C]">({cartCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="md:hidden press-effect inline-flex items-center justify-center min-h-[40px] min-w-[40px] border border-[#D2AD5C]/25 text-[#F3EDE2] hover:border-[#D2AD5C]/60 cursor-pointer"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X className="h-5 w-5" strokeWidth={1.6} /> : <Menu className="h-5 w-5" strokeWidth={1.6} />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {menuOpen && (
        <nav
          className="md:hidden border-t border-[#D2AD5C]/15 bg-[#2C231F] px-4 py-3 animate-page-settle"
          aria-label="Mobile navigation"
        >
          <div className="flex flex-col divide-y divide-[#D2AD5C]/10">
            {NAV_LINKS.map((item) => {
              const active = item.matchNames.includes(route.name);
              return (
                <button
                  key={item.labelKey}
                  type="button"
                  onClick={() => handleNav(item.route)}
                  className={`press-effect flex items-center justify-between py-3.5 text-start text-base font-medium cursor-pointer ${
                    active ? 'text-[#D2AD5C]' : 'text-[#F3EDE2]'
                  }`}
                >
                  <span>{t(item.labelKey)}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => handleNav({ name: 'order-tracking' })}
              className="press-effect py-3.5 text-start text-base text-[#C9BFAF] hover:text-[#F3EDE2] cursor-pointer"
            >
              {t('navOrderTracking')}
            </button>
            <div className="flex items-center justify-between gap-3 py-3.5">
              <span className="inline-flex items-center gap-2 text-sm text-[#C9BFAF]">
                <IconLanguagesCrest className="h-4 w-4 text-[#D2AD5C]" />
                {t('languageLabel')}
              </span>
              <select
                value={locale}
                onChange={(e) => setLocale(e.target.value as LocaleCode)}
                aria-label={t('languageLabel')}
                className="border border-[#D2AD5C]/30 bg-[#3F342F] px-2.5 py-1.5 text-sm text-[#F3EDE2] focus:border-[#D2AD5C] focus:outline-none"
              >
                {locales.map((loc) => (
                  <option key={loc.code} value={loc.code} className="bg-[#2C231F] text-[#F3EDE2]">
                    {loc.nativeLabel}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}
