import { createClient } from '@supabase/supabase-js';

// During `next build` the env vars may be missing on the host (e.g. not yet added in
// Vercel/Netlify). A placeholder keeps the build from crashing; the real values are
// still required at runtime for the app to load and save reviews.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co';
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-anon-key';

export const supabase = createClient(url, key);
