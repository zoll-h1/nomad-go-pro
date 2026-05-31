import 'react-native-url-polyfill/auto';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { env, hasSupabase } from './env';

/**
 * Supabase client. When env keys are absent (placeholder mode), we still
 * construct a no-op client pointed at a dummy URL so call sites don't have to
 * branch — the data layer in src/lib/data.ts decides whether to hit Supabase
 * or the in-memory mock store.
 */
let _client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
  if (_client) return _client;
  if (!hasSupabase) {
    // Construct against placeholders so importing modules don't throw.
    _client = createClient('https://placeholder.supabase.co', 'placeholder-anon-key', {
      auth: {
        storage: AsyncStorage,
        autoRefreshToken: false,
        persistSession: false,
        detectSessionInUrl: false,
      },
    });
    return _client;
  }
  _client = createClient(env.supabaseUrl!, env.supabaseAnonKey!, {
    auth: {
      storage: AsyncStorage,
      autoRefreshToken: true,
      persistSession: true,
      // On native we feed redirect URLs into supabase.auth manually via the
      // deep link handler; on web the SDK can pick them out of window.location.
      detectSessionInUrl: Platform.OS === 'web',
    },
  });
  return _client;
}

export const supabase = getSupabase();
