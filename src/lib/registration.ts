type CodeResult = { code: string | null; expiresAt: string | null };
type Registration = { action: 'register'; code: string; formData: Record<string, unknown> };
type Branches = { action: 'branches' };
type Chairman = { action: 'current' | 'generate' };

export function registrationRequest(input: Branches): Promise<{ branches: string[] }>;
export function registrationRequest(input: Chairman): Promise<CodeResult>;
export function registrationRequest(input: Registration): Promise<{ trustId: string | null }>;
export async function registrationRequest(input: Branches | Chairman | Registration) {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 25000);
  try {
    const response = await fetch('/api/registration', {
      method: 'POST', credentials: 'same-origin', cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal, body: JSON.stringify(input),
    }).catch(() => null);
    const result = await response?.json().catch(() => null);
    if (!response?.ok || result?.success !== true) {
      if (typeof result?.message === 'string') throw new Error(result.message);
      throw new Error(input.action === 'register'
        ? 'Registration could not be confirmed. Check with your branch before submitting again.'
        : 'Could not connect. Please try again.');
    }
    return result;
  } finally {
    window.clearTimeout(timer);
  }
}
