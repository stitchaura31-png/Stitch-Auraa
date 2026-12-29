import { useEffect, useRef, useState } from 'react';

interface TurnstileApi {
  render: (
    container: HTMLElement,
    options: {
      sitekey: string;
      theme?: 'light' | 'dark' | 'auto';
      size?: 'normal' | 'compact' | 'flexible';
      callback?: (token: string) => void;
      'expired-callback'?: () => void;
      'error-callback'?: () => void;
    }
  ) => string;
  reset: (widgetId?: string) => void;
  remove: (widgetId: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

interface PublicSecurityConfig {
  turnstileSiteKey: string | null;
  turnstileEnforced: boolean;
}

let cachedConfigPromise: Promise<PublicSecurityConfig> | null = null;
let scriptLoadPromise: Promise<void> | null = null;

function fetchPublicSecurityConfig(): Promise<PublicSecurityConfig> {
  const buildTimeKey = (import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined)?.trim() || null;
  if (!cachedConfigPromise) {
    cachedConfigPromise = fetch('/api/security/public-config')
      .then(async (res) => {
        if (!res.ok) throw new Error('config fetch failed');
        const data = (await res.json()) as Partial<PublicSecurityConfig>;
        return {
          turnstileSiteKey: data.turnstileSiteKey || buildTimeKey,
          turnstileEnforced: Boolean(data.turnstileEnforced),
        };
      })
      .catch(() => ({
        turnstileSiteKey: buildTimeKey,
        turnstileEnforced: false,
      }));
  }
  return cachedConfigPromise;
}

function loadTurnstileScript(): Promise<void> {
  if (window.turnstile) return Promise.resolve();
  if (scriptLoadPromise) return scriptLoadPromise;

  scriptLoadPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src^="https://challenges.cloudflare.com/turnstile/"]'
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('Failed to load Turnstile')), { once: true });
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      scriptLoadPromise = null;
      reject(new Error('Failed to load Turnstile'));
    };
    document.head.appendChild(script);
  });

  return scriptLoadPromise;
}

interface TurnstileWidgetProps {
  onToken: (token: string | null) => void;
  onActiveChange?: (active: boolean) => void;
  resetSignal?: number;
  size?: 'normal' | 'compact' | 'flexible';
  className?: string;
}

export function TurnstileWidget({
  onToken,
  onActiveChange,
  resetSignal = 0,
  size = 'normal',
  className = '',
}: TurnstileWidgetProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const widgetIdRef = useRef<string | null>(null);
  const onTokenRef = useRef(onToken);
  const onActiveRef = useRef(onActiveChange);
  const [siteKey, setSiteKey] = useState<string | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    onTokenRef.current = onToken;
  }, [onToken]);

  useEffect(() => {
    onActiveRef.current = onActiveChange;
  }, [onActiveChange]);

  useEffect(() => {
    let cancelled = false;
    fetchPublicSecurityConfig().then((cfg) => {
      if (cancelled) return;
      const active = Boolean(cfg.turnstileSiteKey);
      setSiteKey(cfg.turnstileSiteKey);
      onActiveRef.current?.(active);
      if (!active) onTokenRef.current(null);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!siteKey || !containerRef.current) return;
    let cancelled = false;

    loadTurnstileScript()
      .then(() => {
        if (cancelled || !containerRef.current || !window.turnstile) return;
        if (widgetIdRef.current) {
          try {
            window.turnstile.remove(widgetIdRef.current);
          } catch {
            // ignore cleanup errors
          }
          widgetIdRef.current = null;
        }
        widgetIdRef.current = window.turnstile.render(containerRef.current, {
          sitekey: siteKey,
          theme: 'dark',
          size,
          callback: (token: string) => {
            setLoadFailed(false);
            onTokenRef.current(token);
          },
          'expired-callback': () => {
            onTokenRef.current(null);
          },
          'error-callback': () => {
            onTokenRef.current(null);
          },
        });
      })
      .catch(() => {
        if (!cancelled) {
          setLoadFailed(true);
          onTokenRef.current(null);
        }
      });

    return () => {
      cancelled = true;
      if (widgetIdRef.current && window.turnstile) {
        try {
          window.turnstile.remove(widgetIdRef.current);
        } catch {
          // ignore cleanup errors
        }
        widgetIdRef.current = null;
      }
    };
  }, [siteKey, size]);

  useEffect(() => {
    if (resetSignal === 0) return;
    onTokenRef.current(null);
    if (widgetIdRef.current && window.turnstile) {
      try {
        window.turnstile.reset(widgetIdRef.current);
      } catch {
        // ignore reset errors
      }
    }
  }, [resetSignal]);

  if (!siteKey) return null;

  return (
    <div className={className}>
      <div ref={containerRef} />
      {loadFailed && (
        <p className="mt-1.5 text-xs text-[#E8A87C]">
          Verification check could not load. Please disable blockers for challenges.cloudflare.com and refresh.
        </p>
      )}
    </div>
  );
}
