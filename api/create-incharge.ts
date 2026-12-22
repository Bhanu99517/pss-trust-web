/**
 * PSS Trust — retired legacy staff account-creation endpoint.
 * Replace api/create-incharge.ts in full.
 *
 * This route deliberately creates no accounts, accepts no credentials,
 * sends no invitations, and performs no database operations.
 * It is retired for every method, independent of feature flags.
 *
 * A future replacement must use verified, explicitly authorized staff
 * provisioning, independently verified account identity and audited grants.
 * Never restore the old unrestricted service-role account-creation handler.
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
    error: 'This staff-account creation endpoint is retired. Contact an authorized PSS Trust administrator.',
  });
}
