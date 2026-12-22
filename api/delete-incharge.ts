/**
 * PSS Trust — retired legacy account-deletion endpoint.
 * Replace api/delete-incharge.ts in full.
 *
 * This route deliberately performs no authentication-admin or database work.
 * It remains retired for every HTTP method, independent of feature flags,
 * cookies, headers, request body and environment configuration.
 *
 * Future account management must use a separate authorized, audited flow
 * that validates the verified principal, current permissions and target,
 * and revokes active sessions. Do not restore this old service-role route.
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
    error: 'This account-management endpoint is retired. Contact an authorized PSS Trust administrator.',
  });
}
