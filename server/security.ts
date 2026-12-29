export interface TurnstileVerificationResult {
  configured: boolean;
  ok: boolean;
  error?: string;
}

export function isTurnstileConfigured(): boolean {
  return Boolean(process.env.TURNSTILE_SECRET_KEY?.trim());
}

/**
 * Verifies a Cloudflare Turnstile response token on the server.
 * When TURNSTILE_SECRET_KEY is not configured yet, returns { configured: false, ok: true }
 * so the site operates cleanly before Cloudflare onboarding.
 * Once TURNSTILE_SECRET_KEY is set, a valid token is strictly required.
 */
export async function verifyTurnstileToken(
  token: unknown,
  remoteIp?: string
): Promise<TurnstileVerificationResult> {
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();
  if (!secret) {
    return { configured: false, ok: true };
  }

  const cleanToken = typeof token === 'string' ? token.trim() : '';
  if (!cleanToken || cleanToken.length > 2048) {
    return {
      configured: true,
      ok: false,
      error: 'Please complete the human verification check and try again.',
    };
  }

  try {
    const form = new URLSearchParams();
    form.set('secret', secret);
    form.set('response', cleanToken);
    if (remoteIp && remoteIp !== 'unknown') {
      form.set('remoteip', remoteIp);
    }

    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form.toString(),
      signal: AbortSignal.timeout(5000),
    });

    if (!res.ok) {
      return {
        configured: true,
        ok: false,
        error: 'Human verification service could not be reached. Please try again.',
      };
    }

    const data = (await res.json()) as { success?: boolean };
    if (data.success !== true) {
      return {
        configured: true,
        ok: false,
        error: 'Human verification failed. Please refresh and try again.',
      };
    }

    return { configured: true, ok: true };
  } catch {
    return {
      configured: true,
      ok: false,
      error: 'Human verification timed out. Please try again.',
    };
  }
}

export function escapeXml(input: string): string {
  return String(input ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}
