import { createClient, SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

const isPlaceholder =
  !supabaseUrl ||
  !supabaseAnonKey ||
  supabaseUrl.includes('YOUR_PROJECT_ID') ||
  supabaseAnonKey.includes('YOUR_SUPABASE_ANON_KEY');

export const isSupabaseConfigured: boolean = !isPlaceholder;

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    })
  : null;

export function getSupabaseDiagnosticsInfo() {
  let maskedUrl = 'غير معرف (VITE_SUPABASE_URL)';
  if (supabaseUrl && !supabaseUrl.includes('YOUR_PROJECT_ID')) {
    try {
      const parsed = new URL(supabaseUrl);
      maskedUrl = `${parsed.protocol}//${parsed.host}`;
    } catch {
      maskedUrl = supabaseUrl.slice(0, 28) + '...';
    }
  }
  return {
    configured: isSupabaseConfigured,
    hasUrl: Boolean(supabaseUrl && !supabaseUrl.includes('YOUR_PROJECT_ID')),
    hasAnonKey: Boolean(supabaseAnonKey && !supabaseAnonKey.includes('YOUR_SUPABASE_ANON_KEY')),
    maskedUrl,
  };
}
