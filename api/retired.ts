import type { VercelRequest, VercelResponse } from '@vercel/node';
export default function handler(_req: VercelRequest,res: VercelResponse): void {
  res.setHeader('Cache-Control','private, no-store, max-age=0');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.status(410).json({success:false,error:'This old endpoint is retired. Sign in through the current PSS Trust portal.'});
}
