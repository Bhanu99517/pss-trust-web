import { createClient } from '@supabase/supabase-js';

const rawUrl = import.meta.env.VITE_SUPABASE_URL;
const rawKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

const isUrlValid = (url: string | undefined): boolean => {
  if (!url || url.includes('your-supabase-project-url') || url.includes('placeholder')) {
    return false;
  }
  try {
    new URL(url);
    return true;
  } catch (e) {
    return false;
  }
};

const SUPABASE_URL = isUrlValid(rawUrl) ? rawUrl! : 'https://placeholder-project.supabase.co';
const SUPABASE_ANON_KEY = rawKey && !rawKey.includes('your-supabase-anon-key') ? rawKey : 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.dummy';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);