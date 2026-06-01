import Constants, { ExecutionEnvironment } from 'expo-constants';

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

/** Mapbox native SDK is not in Expo Go — only in a dev client / store build. */
export const isExpoGo =
  Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

/** Use real Mapbox only when we have a token AND we're not in Expo Go. */
export const canUseNativeMapbox = hasMapbox && !isExpoGo;

export const hasAnthropic = Boolean(env.anthropicApiKey);
