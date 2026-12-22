/**
 * PSS Trust — retired legacy face-verification route.
 * Replace the currently empty api/face-verification.ts.
 *
 * There is no automated face verification or face-based attendance in
 * this staging release. An enrollment record is not proof of identity
 * or permission to mark attendance.
 *
 * This route does not inspect the request body, access credentials,
 * load face models, process biometric data, issue a session, or write
 * attendance. It stays retired regardless of environment feature flags.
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
    error: 'Face verification is unavailable. Contact authorized PSS Trust staff for attendance assistance.',
  });
}
