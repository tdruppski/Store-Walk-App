import { createClient, SupabaseClient } from "@supabase/supabase-js";

// Lazy-initialized server-side Supabase client
// Avoids build errors when env vars aren't set yet
let _client: SupabaseClient | null = null;

export function getSupabaseAdmin(): SupabaseClient {
  if (!_client) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key =
      process.env.SUPABASE_SERVICE_ROLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!url || !key) {
      throw new Error(
        "Missing Supabase environment variables. See .env.local.example"
      );
    }

    _client = createClient(url, key);
  }
  return _client;
}
