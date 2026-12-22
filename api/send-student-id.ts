/**
 * PSS Trust — retired legacy student-ID email endpoint.
 * Replace api/send-student-id.ts in full.
 *
 * This route accepts no recipient, name, student ID or email content,
 * sends no mail, and logs no personal information. It is unconditionally
 * retired, regardless of HTTP method, credentials or feature flags.
 *
 * Future ID delivery must be tied to an approved student account and
 * verified recipient, use server-generated data and enforce rate limits.
 * Never restore the unrestricted client-driven email sender.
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
    error: 'This student-ID delivery endpoint is retired. Contact PSS Trust for account assistance.',
  });
}
