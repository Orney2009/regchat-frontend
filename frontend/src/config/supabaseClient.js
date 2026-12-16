import { createClient } from "@supabase/supabase-js";
import { AUTH_STORAGE_KEY, authStorage } from "./authStorage";
import { SUPABASE_CONFIG, hasSupabaseConfig } from "./env";

export const supabase = hasSupabaseConfig
  ? createClient(SUPABASE_CONFIG.url, SUPABASE_CONFIG.anonKey, {
      auth: { storage: authStorage, storageKey: AUTH_STORAGE_KEY },
    })
  : null;
