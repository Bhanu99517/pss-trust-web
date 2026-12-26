/**
 * PSS Trust — frontend-only local development server.
 * Replace server.ts at the repository root.
 *
 * npm run dev -> http://127.0.0.1:3000
 * No Express legacy APIs, Supabase admin client, SMTP, OTP store or uploads.
 * All authentication and data operations must be tested on the isolated
 * HTTPS Vercel staging deployment with its separate Supabase project.
 *
 * The Vercel production build continues to use vite build, not this file.
 * Never expose this development server to the internet or use real student
 * data, credentials, database exports or private uploads in the project.
 */
import { createServer, type Plugin } from 'vite';
import { fileURLToPath } from 'node:url';
import { posix as path } from 'node:path';
import type { ServerResponse } from 'node:http';

const ROOT = fileURLToPath(new URL('.', import.meta.url));
const HOST = '127.0.0.1';
const DEFAULT_PORT = 3000;

const MODERN_APIS = new Set(['/api/auth', '/api/otp', '/api/attendance', '/api/dashboard', '/api/registration', '/api/face']);
const LEGACY_APIS = new Set([
  '/api/send-login-otp', '/api/verify-login-otp',
  '/api/send-signup-otp', '/api/verify-signup-otp',
  '/api/get-signup-code', '/api/generate-signup-code',
  '/api/send-application-otp', '/api/verify-application-otp',
  '/api/application-otp',
  '/api/create-incharge', '/api/delete-incharge',
  '/api/register-student', '/api/send-student-id',
  '/api/verify-student', '/api/notify-approval',
  '/api/branches', '/api/students', '/api/fee-applications',
]);

function localPort(): number {
  const raw = process.env.PSS_LOCAL_PORT;
  if (raw === undefined || raw === '') return DEFAULT_PORT;
  if (!/^\d+$/.test(raw)) throw new Error('Invalid PSS_LOCAL_PORT.');
  const port = Number(raw);
  if (!Number.isInteger(port) || port < 1024 || port > 65535) {
    throw new Error('PSS_LOCAL_PORT must be between 1024 and 65535.');
  }
  return port;
}

/** Normalize encoded paths before deciding whether to serve anything. */
function cleanPath(url: string | undefined): string | null {
  if (!url || !url.startsWith('/') || url.startsWith('//')) return null;
  let value = url.split(/[?#]/, 1)[0];
  try {
    // Reject malformed encodings and handle nested percent encoding.
    for (let round = 0; round < 4; round += 1) {
      if (!/%[0-9a-f]{2}/i.test(value)) break;
      value = decodeURIComponent(value);
    }
    if (/%[0-9a-f]{2}/i.test(value) || /[\u0000-\u001f\u007f]/.test(value)) return null;
    value = path.normalize(value.replace(/\\/g, '/')).toLowerCase();
    if (!value.startsWith('/')) return null;
    return value.length > 1 ? value.replace(/\/+$/, '') : value;
  } catch {
    return null;
  }
}

function jsonError(res: ServerResponse, status: number, code: string, error: string): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'private, no-store, max-age=0');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  res.end(JSON.stringify({ success: false, code, error }));
}

function legacyApi(value: string): boolean {
  for (const route of LEGACY_APIS) {
    if (value === route || value.startsWith(route + '/')) return true;
  }
  return false;
}

function localGuard(port: number): Plugin {
  return {
    name: 'pss-local-frontend-only',
    enforce: 'pre',
    configureServer(server) {
      // Runs before Vite's static files, transforms and SPA fallback.
      server.middlewares.use((req, res, next) => {
        const host = req.headers.host;
        if (host !== HOST + ':' + port && host !== 'localhost:' + port) {
          jsonError(res, 403, 'local-host-required', 'This development server is local only.');
          return;
        }
        const value = cleanPath(req.url);
        if (value === null) {
          jsonError(res, 400, 'invalid-path', 'Invalid local request path.');
          return;
        }

        if (value === '/api' || value.startsWith('/api/')) {
          if (legacyApi(value)) {
            jsonError(res, 410, 'legacy-endpoint-retired', 'This legacy endpoint is retired.');
          } else if (MODERN_APIS.has(value)) {
            jsonError(res, 503, 'staging-required', 'Use the isolated HTTPS staging deployment to test this API.');
          } else {
            jsonError(res, 503, 'local-api-disabled', 'Backend APIs are disabled on the local development server.');
          }
          return;
        }

        // Do not expose legacy upload folders, private backup files or
        // server-side sources through Vite's file serving paths.
        const segments = value.split('/');
        if (segments.some(segment =>
          segment === 'uploads' || segment === 'api' || segment === '.git' ||
          segment === '.env' || segment.startsWith('.env.') ||
          segment === 'server.ts' || segment.endsWith('.sql') ||
          /\.(?:pem|key|pfx|p12|cer|crt|sqlite|db|bak)$/.test(segment)
        )) {
          jsonError(res, 403, 'private-file-blocked', 'This local resource is not available.');
          return;
        }

        // Only public frontend assets and read-only navigation are served.
        if (req.method !== 'GET' && req.method !== 'HEAD') {
          res.setHeader('Allow', 'GET, HEAD');
          jsonError(res, 405, 'method-not-allowed', 'This local server serves frontend files only.');
          return;
        }

        res.setHeader('X-Robots-Tag', 'noindex, nofollow');
        next();
      });
    },
  };
}

async function startServer(): Promise<void> {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('This server is for local development only. Use npm run build and the configured Vercel deployment.');
  }

  const port = localPort();
  const vite = await createServer({
    root: ROOT,
    mode: 'development',
    appType: 'spa',
    // Local UI testing must not load or expose backend environment values.
    envFile: false,
    envPrefix: [],
    define: {
      'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(''),
      'import.meta.env.VITE_SUPABASE_ANON_KEY': JSON.stringify(''),
    },
    plugins: [localGuard(port)],
    server: {
      host: HOST,
      port,
      strictPort: true,
      cors: false,
      allowedHosts: [],
      open: false,
      fs: {
        strict: true,
        allow: [ROOT],
        deny: [
          '**/.env', '**/.env.*', '**/.git/**',
          '**/api/**', '**/uploads/**', '**/server.ts',
          '**/*.{sql,crt,cer,pem,key,pfx,p12,sqlite,db,bak}',
        ],
      },
    },
  });

  // Fail closed if a future vite.config.ts introduces a backend proxy.
  if (vite.config.server.proxy && Object.keys(vite.config.server.proxy).length > 0) {
    await vite.close();
    throw new Error('Local backend proxies are disabled.');
  }

  try {
    await vite.listen();
  } catch (error) {
    await vite.close();
    throw error;
  }

  console.info('PSS Trust frontend: http://' + HOST + ':' + port);
  console.info('Local backend APIs and private uploads are disabled.');
  console.info('Use the isolated HTTPS staging deployment for authenticated testing.');

  let shuttingDown = false;
  const stop = async () => {
    if (shuttingDown) return;
    shuttingDown = true;
    try { await vite.close(); }
    finally { process.exitCode = 0; }
  };
  process.once('SIGINT', () => { void stop(); });
  process.once('SIGTERM', () => { void stop(); });
}

void startServer().catch(() => {
  // No environment variables, credentials or private request logs.
  console.error('Unable to start the local frontend server. Check the development configuration and port.');
  process.exitCode = 1;
});
