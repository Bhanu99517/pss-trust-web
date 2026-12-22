/**
 * PSS Trust — retired legacy student registration endpoint.
 * Replace api/register-student.ts in full.
 *
 * This route no longer accepts personal data, creates student rows,
 * allocates Trust IDs, or sends email. It is unconditionally retired.
 *
 * Future onboarding must use a verified, approved account-registration
 * flow with identity binding, scoped authorization, validated fields,
 * transactional ID allocation and audited writes. Preserve existing
 * student records. Never restore the unrestricted service-role endpoint.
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
    error: 'This registration endpoint is retired. Contact PSS Trust for approved student onboarding.',
  });
}
