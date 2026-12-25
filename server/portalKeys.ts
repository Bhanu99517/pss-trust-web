// Server only. No caller controls the Supabase origin.
export const originalProject = 'cnhdlvvuoebmshnxmyvg';

export function cleanSetting(value?: string): string {
  const s = value?.trim() || '';
  return s.length >= 2 && (s[0] === '"' || s[0] === "'") && s[0] === s.at(-1)
    ? s.slice(1,-1).trim() : s;
}

function matches(key: string, role: 'service_role' | 'anon'): boolean {
  if (!key || key.length > 16384) return false;
  const prefix = role === 'anon' ? 'sb_publishable_' : 'sb_secret_';
  // Supabase authenticates opaque API keys against the pinned project.
  if (key.startsWith(prefix)) return /^[A-Za-z0-9_-]+$/.test(key.slice(prefix.length));
  // Reject wrong-project legacy keys before any network call.
  const parts = key.split('.');
  if (parts.length !== 3 || parts.some(part => !/^[A-Za-z0-9_-]+$/.test(part))) return false;
  try {
    const c = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
    return c?.ref === originalProject && c?.role === role;
  } catch { return false; }
}

export function serviceKey(): string | undefined {
  return [process.env.SUPABASE_SERVICE_ROLE_KEY, process.env.SUPABASE_SECRET_KEY, process.env.SUPABASE_SERVICE_KEY]
    .map(cleanSetting).find(k => matches(k, 'service_role'));
}

export function publicKey(): string | undefined {
  return [process.env.SUPABASE_ANON_KEY, process.env.SUPABASE_PUBLISHABLE_KEY,
    process.env.VITE_SUPABASE_ANON_KEY, process.env.VITE_SUPABASE_PUBLISHABLE_KEY]
    .map(cleanSetting).find(k => matches(k, 'anon'));
}
