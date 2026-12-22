/**
 * PSS Trust — retired legacy branch-administration endpoint.
 * Replace api/branches/index.ts in full.
 *
 * The old endpoint exposed privileged branch reads and mutations.
 * This replacement rejects every request (including rewritten branch-ID
 * routes) without reading or modifying database records or locations.
 *
 * Approved staff use POST /api/attendance with action "list-branches"
 * to obtain only their assigned attendance-view/mark permissions.
 * Public branch listings or branch administration need separate,
 * explicitly authorized, field-limited APIs. Do not restore this handler.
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
    error: 'This branch-management endpoint is retired. Contact PSS Trust for assistance.',
  });
}
