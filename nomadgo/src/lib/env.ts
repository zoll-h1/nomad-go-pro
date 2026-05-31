import Constants from 'expo-constants';

interface AppEnv {
  supabaseUrl: string | undefined;
  supabaseAnonKey: string | undefined;
  mapboxToken: string | undefined;
  anthropicApiKey: string | undefined;
}

const extra = (Constants.expoConfig?.extra ?? {}) as Partial<AppEnv>;

/**
 * Centralized env access. Falls back to process.env so the same code
 * paths work in tests and node scripts.
 */
export const env: AppEnv = {
  supabaseUrl: extra.supabaseUrl ?? process.env.EXPO_PUBLIC_SUPABASE_URL,
  supabaseAnonKey: extra.supabaseAnonKey ?? process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
  mapboxToken: extra.mapboxToken ?? process.env.EXPO_PUBLIC_MAPBOX_TOKEN,
  anthropicApiKey: extra.anthropicApiKey ?? process.env.EXPO_PUBLIC_ANTHROPIC_API_KEY,
};

export const hasSupabase = Boolean(env.supabaseUrl && env.supabaseAnonKey);
export const hasMapbox = Boolean(env.mapboxToken);
export const hasAnthropic = Boolean(env.anthropicApiKey);
