import { randomUUID } from 'node:crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import { originalProject } from './portalKeys.js';

const bucket = 'student-face-photos';
const prefix = 'https://' + originalProject + '.supabase.co/storage/v1/object/authenticated/' + bucket + '/';

export function decodePhoto(value: unknown): Buffer | null {
  if (typeof value !== 'string' || value.length > 699052 || !/^[A-Za-z0-9+/]+={0,2}$/.test(value)) return null;
  const bytes = Buffer.from(value, 'base64');
  if (bytes.length > 524288 || bytes.length < 5 || bytes.readUIntBE(0,3) !== 0xffd8ff ||
      bytes.readUInt16BE(bytes.length - 2) !== 0xffd9 || bytes.toString('base64') !== value) return null;
  return bytes;
}

// Check the code or staff grant before writing storage. Recheck it in the
// transaction attaching the photo so a concurrent revocation cannot be missed.
export async function saveWithPhoto(db: SupabaseClient, bytes: Buffer,
  rpc: 'pss_student_signup' | 'pss_recapture_face', hash: string | null,
  operation: Record<string, unknown>) {
  const call = (op: Record<string, unknown>) => db.rpc(rpc, {
    p_session_hash: hash, p_operation: op,
  }).abortSignal(AbortSignal.timeout(12000));
  const check = await call({...operation, action:'prepare-photo'});
  if (check.error || check.data?.ok !== true || check.data?.photoReady !== true) return check;

  const path = randomUUID() + '.jpg';
  const storage = db.storage.from(bucket);
  const upload = await storage.upload(path, bytes, {contentType:'image/jpeg', upsert:false, cacheControl:'0'});
  if (upload.error) throw new Error('Photo upload failed.');
  const result = await call({...operation, imageUrl:prefix + path});
  // A lost response may have committed. Never remove a possibly referenced file.
  if (result.data?.ok === false || (result.error && result.status >= 400 && result.status < 500)) {
    await storage.remove([path]);
  } else if (result.data?.ok === true) {
    const old = result.data.previousImageUrl;
    if (typeof old === 'string' && old.startsWith(prefix) && /^[a-f0-9-]{36}\.jpg$/.test(old.slice(prefix.length))) {
      await storage.remove([old.slice(prefix.length)]);
    }
    delete result.data.previousImageUrl;
  }
  return result;
}
