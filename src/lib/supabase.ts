import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { credentialsForHost } from '../config/supabaseProjects';

/**
 * Supabase client.
 *
 * Credentials come from env vars (Vite: VITE_-prefixed). When they are not
 * configured, `isSupabaseConfigured` is false and every repository in
 * src/data falls back to local seed data (src/data/demoStore.ts), so the app
 * remains fully runnable in local/demo mode.
 *
 * NEVER hardcode URLs or keys here. The §14 integrations wizard will later
 * manage service-level secrets server-side; these vars are only the
 * browser-safe anon key for direct table reads/writes under RLS.
 */
/**
 * §R38 — the credentials are chosen by ADDRESS through the ONE owner
 * (`src/config/supabaseProjects.ts`), exactly as the data mode already is.
 * The demo address reads the demo project; the app address reads its OWN project and FAILS CLOSED when
 * that project is not configured — it never borrows the demo project, which would show sample data to a
 * real brand. Only a PUBLIC (anon) key can ever be read here; the privileged service key lives in the
 * server-side functions.
 */
const { url: supabaseUrl, publicKey: supabaseAnonKey } = credentialsForHost();

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl!, supabaseAnonKey!)
  : null;
