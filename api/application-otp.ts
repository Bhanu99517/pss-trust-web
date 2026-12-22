/**
 * PSS Trust — retired legacy fee-application OTP endpoint.
 * Replace api/application-otp.ts in full.
 *
 * This endpoint sends no OTP, verifies no code, issues no session, and
 * never reads or mutates OTP records. It is unconditionally retired.
 *
 * A future fee-application flow must require a verified, authorized
 * student account and application-specific server authorization.
 * Never reuse the retired email-only OTP flow or the login OTP store.
 * The separate modern /api/auth flow is not affected by this handler.
 */
import type { VercelResponse } from '@vercel/node';

export default function handler(_req: unknown, res: VercelResponse): void {
  res.setHeader('Cache-Control', 'private, no-store, max-age=0');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');

  res.status(410).json({
    success: false,
    code: 'legacy-endpoint-retired',
    error: 'This fee-application verification endpoint is retired. Contact PSS Trust for assistance.',
  });
}
