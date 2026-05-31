/**
 * Auth helpers around Supabase. When env vars are missing we fall back to
 * an anonymous local-only profile so the demo always boots.
 *
 * Production flows:
 *   - signInWithMagicLink(email) — sends a magic link via Supabase Auth and
 *     resolves once the user taps it (deep link `nomadgo://auth-callback`).
 *   - signInWithGoogle() — kicks off the OAuth dance using expo-web-browser.
 */
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import type { Session, User } from '@supabase/supabase-js';
import { hasSupabase, env } from './env';
import { supabase } from './supabase';

WebBrowser.maybeCompleteAuthSession();

export const AUTH_REDIRECT_PATH = 'auth-callback';

export function getAuthRedirectUrl(): string {
  // Use Expo's Linking helper so we get the right scheme on both native
  // (nomadgo://auth-callback) and web (https://.../auth-callback).
  return Linking.createURL(AUTH_REDIRECT_PATH);
}

export async function getSession(): Promise<Session | null> {
  if (!hasSupabase) return null;
  const { data, error } = await supabase.auth.getSession();
  if (error) return null;
  return data.session ?? null;
}

export async function getUser(): Promise<User | null> {
  if (!hasSupabase) return null;
  const { data } = await supabase.auth.getUser();
  return data.user ?? null;
}

export interface MagicLinkResult {
  ok: boolean;
  message: string;
}

export async function signInWithMagicLink(email: string): Promise<MagicLinkResult> {
  if (!hasSupabase) {
    return {
      ok: false,
      message: 'Supabase env not configured; running in anonymous mode.',
    };
  }
  const { error } = await supabase.auth.signInWithOtp({
    email: email.trim().toLowerCase(),
    options: {
      emailRedirectTo: getAuthRedirectUrl(),
      shouldCreateUser: true,
    },
  });
  if (error) {
    return { ok: false, message: error.message };
  }
  return {
    ok: true,
    message: 'Check your email for a magic sign-in link.',
  };
}

export async function signInWithGoogle(): Promise<MagicLinkResult> {
  if (!hasSupabase) {
    return {
      ok: false,
      message: 'Supabase env not configured; running in anonymous mode.',
    };
  }
  const redirectTo = getAuthRedirectUrl();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      skipBrowserRedirect: true,
    },
  });
  if (error || !data?.url) {
    return { ok: false, message: error?.message ?? 'Google sign-in unavailable.' };
  }
  // Open the OAuth URL inside an in-app browser session that closes itself
  // when the redirect URL is hit.
  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (result.type !== 'success' || !result.url) {
    return { ok: false, message: 'Google sign-in cancelled.' };
  }
  // Pull tokens out of the redirect URL and hand them to Supabase.
  const url = new URL(result.url.replace('#', '?'));
  const access_token = url.searchParams.get('access_token');
  const refresh_token = url.searchParams.get('refresh_token');
  if (access_token && refresh_token) {
    const { error: setErr } = await supabase.auth.setSession({ access_token, refresh_token });
    if (setErr) return { ok: false, message: setErr.message };
  }
  return { ok: true, message: 'Signed in with Google.' };
}

export async function signOut(): Promise<void> {
  if (!hasSupabase) return;
  await supabase.auth.signOut();
}

/**
 * Subscribe to auth state changes. Returns the unsubscribe handle.
 * In anonymous mode this is a no-op.
 */
export function onAuthStateChange(
  cb: (session: Session | null) => void,
): () => void {
  if (!hasSupabase) {
    return () => undefined;
  }
  const { data } = supabase.auth.onAuthStateChange((_event, session) => {
    cb(session);
  });
  return () => data.subscription.unsubscribe();
}

/**
 * Convenience flag: are we relying on the local anonymous profile?
 */
export const isAnonymousMode = !hasSupabase;

/** Surfaces the Anthropic key existence for the AI screen header. */
export function debugEnvSummary(): string {
  const parts: string[] = [];
  parts.push(hasSupabase ? 'supabase=on' : 'supabase=off');
  parts.push(env.mapboxToken ? 'mapbox=on' : 'mapbox=off');
  parts.push(env.anthropicApiKey ? 'anthropic=on' : 'anthropic=off');
  return parts.join(' · ');
}
