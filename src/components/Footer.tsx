import { useCatalog } from '../context/CatalogContext';
import { useI18n } from '../context/I18nContext';
import type { PageRoute } from '../types';

interface FooterProps {
  onNavigate: (route: PageRoute) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  const { sections } = useCatalog();
  const { localeInfo, t } = useI18n();
  return (
    <footer className="mt-20 border-t border-[#D2AD5C]/20 bg-[#2C231F] text-[#C9BFAF]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          {/* Brand column */}
          <div className="md:col-span-4 space-y-5">
            <button
              type="button"
              onClick={() => onNavigate({ name: 'home' })}
              className="press-effect block text-left cursor-pointer"
              aria-label="Stitch Auraa home"
            >
              <img
                src="/assets/catalog/logo/sa-logo.png"
                alt="Stitch Auraa"
                className="h-24 w-auto object-contain"
              />
            </button>
            <p className="max-w-xs text-sm leading-relaxed text-[#C9BFAF]">
              Embroidered Orthodox church vestments and custom liturgical commissions, priced in Euro for parishes and clergy worldwide.
            </p>
            <div className="space-y-1.5 text-sm text-[#F3EDE2]">
              <p>
                <a
                  href="mailto:stitchaura31@gmail.com"
                  className="underline decoration-[#D2AD5C]/40 underline-offset-4 hover:text-[#D2AD5C] transition-colors"
                >
                  stitchaura31@gmail.com
                </a>
              </p>
              <p className="tnum">
                <a
                  href="tel:+923336343580"
                  className="underline decoration-[#D2AD5C]/40 underline-offset-4 hover:text-[#D2AD5C] transition-colors"
                >
                  +92 3336 343580
                </a>
                <span className="mx-2 text-[#C9BFAF]/60">·</span>
                <a
                  href="https://wa.me/923336343580"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline decoration-[#D2AD5C]/40 underline-offset-4 hover:text-[#D2AD5C] transition-colors"
                >
                  WhatsApp
                </a>
              </p>
            </div>
          </div>

          {/* Collection links */}
          <div className="md:col-span-4">
            <h3 className="font-serif text-lg font-medium text-[#F3EDE2] mb-4">{t('footerCollection')}</h3>
            <ul className="grid grid-cols-2 gap-y-2.5 gap-x-4 text-sm">
              {sections.map((sec) => (
                <li key={sec.slug}>
                  <button
                    type="button"
                    onClick={() => onNavigate({ name: 'products', section: sec.slug })}
                    className="press-effect hover:text-[#D2AD5C] transition-colors cursor-pointer text-start"
                  >
                    {sec.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Atelier & Policies */}
          <div className="md:col-span-2">
            <h3 className="font-serif text-lg font-medium text-[#F3EDE2] mb-4">{t('footerAtelier')}</h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <button type="button" onClick={() => onNavigate({ name: 'custom-design' })} className="hover:text-[#D2AD5C] transition-colors cursor-pointer">
                  {t('navCustomDesign')}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate({ name: 'size-guide' })} className="hover:text-[#D2AD5C] transition-colors cursor-pointer">
                  {t('navSizeGuide')}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate({ name: 'order-tracking' })} className="hover:text-[#D2AD5C] transition-colors cursor-pointer">
                  {t('navOrderTracking')}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate({ name: 'contact' })} className="hover:text-[#D2AD5C] transition-colors cursor-pointer">
                  {t('navContact')}
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2">
            <h3 className="font-serif text-lg font-medium text-[#F3EDE2] mb-4">{t('footerPolicies')}</h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <button type="button" onClick={() => onNavigate({ name: 'shipping' })} className="hover:text-[#D2AD5C] transition-colors cursor-pointer">
                  {t('footerShipping')}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate({ name: 'returns' })} className="hover:text-[#D2AD5C] transition-colors cursor-pointer">
                  {t('footerReturns')}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate({ name: 'privacy' })} className="hover:text-[#D2AD5C] transition-colors cursor-pointer">
                  {t('footerPrivacy')}
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate({ name: 'terms' })} className="hover:text-[#D2AD5C] transition-colors cursor-pointer">
                  {t('footerTerms')}
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-[#D2AD5C]/15 pt-6 text-xs text-[#C9BFAF] sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Stitch Auraa. {t('footerCopyright')}</p>
          <p>{t('footerTagline')}</p>
        </div>

        {localeInfo.needsHumanReview && t('reviewNotice') && (
          <p className="mt-3 text-[11px] italic text-[#C9BFAF]/80">
            {t('reviewNotice')}
          </p>
        )}
      </div>
    </footer>
  );
}
