// Server only. No caller controls the Supabase origin.
export const originalProject = 'cnhdlvvuoebmshnxmyvg';

export function cleanSetting(value?: string): string {
  const s = value?.trim() || '';
  return s.length >= 2 && (s[0] === '"' || s[0] === "'") && s[0] === s.at(-1)
    ? s.slice(1,-1).trim() : s;
}

// Only for single-line encoded keys. Reject pasted files/multiple settings,
// and never strip arbitrary characters from passwords or request values.
export function encodedSetting(name: string): string {
  const unwrap = (s?: string) => cleanSetting(cleanSetting(s).replace(/(?:\\r|\\n)+$/, ''));
  const value = unwrap(process.env[name]);
  const assignment = /^([A-Z_]+)\s*=\s*(.*)$/.exec(value);
  return assignment && assignment[1] === name ? unwrap(assignment[2]) : value;
}

type Role = 'service_role' | 'anon';
const aliases: Record<Role, string[]> = {
  service_role: ['SUPABASE_SERVICE_ROLE_KEY', 'SUPABASE_SECRET_KEY', 'SUPABASE_SERVICE_KEY'],
  anon: ['SUPABASE_ANON_KEY', 'SUPABASE_PUBLISHABLE_KEY',
    'VITE_SUPABASE_ANON_KEY', 'VITE_SUPABASE_PUBLISHABLE_KEY'],
};

function keyIssue(key: string, role: Role): 'format' | 'role' | 'project' | null {
  if (!key || key.length > 16384) return 'format';
  const prefix = role === 'anon' ? 'sb_publishable_' : 'sb_secret_';
  // Supabase authenticates opaque API keys against the pinned project.
  if (key.startsWith(prefix)) return /^[A-Za-z0-9_-]+$/.test(key.slice(prefix.length)) ? null : 'format';
  if (/^sb_(publishable|secret)_/.test(key)) return 'role';
  // Reject wrong-project legacy keys before any network call.
  const parts = key.split('.');
  if (parts.length !== 3 || parts.some(part => !/^[A-Za-z0-9_-]+$/.test(part))) return 'format';
  try {
    const c = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
    if (typeof c?.ref !== 'string' || typeof c?.role !== 'string') return 'format';
    if (c.ref !== originalProject) return 'project';
    return c.role === role ? null : 'role';
  } catch { return 'format'; }
}

// Two non-VITE server variables have sometimes been filled in reverse.
// Only recover a complete, complementary pair. Never read a private key
// from a VITE_* field or send a service credential to password Auth.
function reversedPair() {
  const publicValue = encodedSetting('SUPABASE_SERVICE_ROLE_KEY');
  const privateValue = encodedSetting('SUPABASE_ANON_KEY');
  if (keyIssue(publicValue, 'anon') || keyIssue(privateValue, 'service_role')) return null;
  return { service_role: privateValue, anon: publicValue };
}

function resolveKey(role: Role) {
  let issue = 'missing';
  for (const name of aliases[role]) {
    const key = encodedSetting(name);
    if (!key) continue;
    const problem = keyIssue(key, role);
    if (!problem) return { key, issue: null };
    if (issue === 'missing') issue = problem;
  }
  const pair = reversedPair();
  if (pair) return { key: pair[role], issue: null };
  return { key: undefined, issue };
}

export const serviceKey = () => resolveKey('service_role').key;
export const publicKey = () => resolveKey('anon').key;

// Fixed diagnostic categories for server logs only, never key contents.
export const keyIssues = () => ({
  database: resolveKey('service_role').issue,
  passwordAuth: resolveKey('anon').issue,
});
