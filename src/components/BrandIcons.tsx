import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement>;

/** Refined bespoke atelier bag icon for the header Cart button. */
export function IconAtelierBag({ className = 'h-4 w-4', ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <path d="M5.5 8.5h13l1.1 10.6a2 2 0 0 1-2 2.2H6.4a2 2 0 0 1-2-2.2L5.5 8.5Z" />
      <path d="M8.5 8.5V6.6a3.5 3.5 0 0 1 7 0v1.9" />
      <path d="M12 12.2v4.6" />
      <path d="M9.8 14.5h4.4" />
      <path d="M5.2 11.4h13.6" opacity="0.45" strokeDasharray="1.5 2" />
    </svg>
  );
}

/** Refined meridian crest icon for the Language selector. */
export function IconLanguagesCrest({ className = 'h-4 w-4', ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.45"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <circle cx="12" cy="12" r="8.5" />
      <ellipse cx="12" cy="12" rx="4" ry="8.5" />
      <path d="M3.8 9.2h16.4" />
      <path d="M3.8 14.8h16.4" />
      <path d="M12 1.8v1.4" />
      <path d="M12 20.8v1.4" />
    </svg>
  );
}

/** Special concierge speech medallion with golden star emblem for Ask Support. */
export function IconSupportConcierge({ className = 'h-5 w-5', ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      {...props}
    >
      <path d="M12 3.2c-5 0-9 3.6-9 8 0 2 .9 3.9 2.4 5.3l-.9 3.8a.6.6 0 0 0 .8.7l4-1.5c.9.2 1.8.3 2.7.3 5 0 9-3.6 9-8s-4-8.6-9-8.6Z" />
      <path
        d="M12 6.8l1.1 2.7 2.7 1.1-2.7 1.1L12 14.4l-1.1-2.7-2.7-1.1 2.7-1.1L12 6.8Z"
        fill="currentColor"
        fillOpacity="0.22"
      />
      <circle cx="17.8" cy="6.2" r="1.1" fill="currentColor" stroke="none" />
    </svg>
  );
}

function IconCatAll(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M12 3.2l3 3-3 3-3-3 3-3Z" />
      <path d="M12 14.8l3 3-3 3-3-3 3-3Z" />
      <path d="M6.2 9l3 3-3 3-3-3 3-3Z" />
      <path d="M17.8 9l3 3-3 3-3-3 3-3Z" />
    </svg>
  );
}

function IconCatPriest(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M9.5 4.2h5L19.5 14a6.8 6.8 0 0 1-1.7 6.2H6.2A6.8 6.8 0 0 1 4.5 14l5-9.8Z" />
      <path d="M9.5 4.2a2.5 2.5 0 0 0 5 0" />
      <path d="M12 9.2v6.6" />
      <path d="M9.3 11.8h5.4" />
    </svg>
  );
}

function IconCatDeacon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M8.5 3.8h7l3 4-2.2 2.2-1.3-1v11.2H9V9l-1.3 1L5.5 7.8l3-4Z" />
      <path d="M14.5 4.2L9.3 18.8" />
      <path d="M8.8 18.8h6.4" opacity="0.5" />
    </svg>
  );
}

function IconCatBishop(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M12 2.6v3.4" />
      <path d="M10.4 4h3.2" />
      <path d="M5.4 17.5C4.5 12.2 7.2 7.8 12 6.2c4.8 1.6 7.5 6 6.6 11.3" />
      <path d="M4.8 17.5h14.4v2.6H4.8z" />
      <path d="M12 10.2v4.6" />
      <path d="M9.8 12.4h4.4" />
    </svg>
  );
}

function IconCatShroud(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <rect x="3.2" y="5.5" width="17.6" height="11.5" rx="0.8" />
      <rect x="5.6" y="7.9" width="12.8" height="6.7" opacity="0.45" />
      <path d="M12 9.2v4.1" />
      <path d="M10.1 11.2h3.8" />
      <path d="M5 17v2.4M8.5 17v2.4M12 17v2.4M15.5 17v2.4M19 17v2.4" />
    </svg>
  );
}

function IconCatStole(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M8.8 3.2c0 2.6 1.4 3.4 3.2 3.4s3.2-.8 3.2-3.4" />
      <path d="M8.8 3.2H7v16h10v-16h-1.8" />
      <path d="M12 6.6V19.2" />
      <path d="M7.8 19.2v2M10.6 19.2v2M13.4 19.2v2M16.2 19.2v2" />
      <circle cx="9.6" cy="11.2" r="0.6" fill="currentColor" stroke="none" />
      <circle cx="14.4" cy="11.2" r="0.6" fill="currentColor" stroke="none" />
      <circle cx="9.6" cy="15" r="0.6" fill="currentColor" stroke="none" />
      <circle cx="14.4" cy="15" r="0.6" fill="currentColor" stroke="none" />
    </svg>
  );
}

function IconCatAltarBoy(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M9 4.5h6l3.2 3.8-2.2 2-1.4-1.4v10.8H9.4V8.9L8 10.3l-2.2-2L9 4.5Z" />
      <path d="M9.4 9.5l5.2 4.8" opacity="0.7" />
      <path d="M14.6 9.5l-5.2 4.8" opacity="0.7" />
    </svg>
  );
}

function IconCatEpigonation(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M12 3.4l7.6 7.6-7.6 7.6L4.4 11 12 3.4Z" />
      <path d="M12 8.2v5.6" />
      <path d="M9.4 10.9h5.2" />
      <path d="M4.4 11v2.6" />
      <path d="M19.6 11v2.6" />
      <path d="M12 18.6v2.8" />
    </svg>
  );
}

function IconCatFlag(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M4.8 4.4h14.4" />
      <path d="M6.8 4.4v15.4l2.6-2.4L12 20l2.6-2.6 2.6 2.4V4.4" />
      <path d="M12 7.8v5.2" />
      <path d="M9.7 10.1h4.6" />
    </svg>
  );
}

function IconCatDefault(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M12 3.5l2.3 6.2 6.2 2.3-6.2 2.3L12 20.5l-2.3-6.2-6.2-2.3 6.2-2.3L12 3.5Z" />
    </svg>
  );
}

export function CategoryIcon({ slug, className = 'h-4 w-4' }: { slug: string; className?: string }) {
  switch (slug) {
    case 'all':
      return <IconCatAll className={className} />;
    case 'priest-vestments':
      return <IconCatPriest className={className} />;
    case 'deacon-vestments':
      return <IconCatDeacon className={className} />;
    case 'bishop-vestments':
      return <IconCatBishop className={className} />;
    case 'holy-shrouds':
      return <IconCatShroud className={className} />;
    case 'stoles':
      return <IconCatStole className={className} />;
    case 'altar-boy-vestments':
      return <IconCatAltarBoy className={className} />;
    case 'epigonatia':
      return <IconCatEpigonation className={className} />;
    case 'flags':
      return <IconCatFlag className={className} />;
    default:
      return <IconCatDefault className={className} />;
  }
}
