import 'react-native-gesture-handler';
import React, { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import * as Linking from 'expo-linking';
import { useSettingsStore } from '../src/stores/settingsStore';
import { colors } from '../src/theme';
import { XpFlyUp } from '../src/components/profile/XpFlyUp';
import { supabase } from '../src/lib/supabase';
import { hasSupabase } from '../src/lib/env';
import { initNotifications } from '../src/lib/notifications';

function useAuthGate() {
  const segments = useSegments();
  const router = useRouter();
  const hasCompletedOnboarding = useSettingsStore((s) => s.hasCompletedOnboarding);

  useEffect(() => {
    const inAuth = segments[0] === '(auth)';
    if (!hasCompletedOnboarding && !inAuth) {
      router.replace('/(auth)/onboarding');
    } else if (hasCompletedOnboarding && inAuth) {
      router.replace('/(tabs)');
    }
  }, [hasCompletedOnboarding, segments, router]);
}

/**
 * Deep link listener: when Supabase's magic-link callback opens our app via
 * `nomadgo://auth-callback#access_token=…&refresh_token=…`, we extract the
 * tokens and hand them to supabase.auth so the session listener fires.
 */
function useDeepLinkAuth() {
  useEffect(() => {
    if (!hasSupabase) return;
    const handle = async (url: string) => {
      try {
        const parsed = new URL(url.replace('#', '?'));
        const access_token = parsed.searchParams.get('access_token');
        const refresh_token = parsed.searchParams.get('refresh_token');
        if (access_token && refresh_token) {
          await supabase.auth.setSession({ access_token, refresh_token });
        }
      } catch {
        // Non-auth deep links are ignored here.
      }
    };
    Linking.getInitialURL().then((url) => {
      if (url) handle(url);
    });
    const sub = Linking.addEventListener('url', (e) => handle(e.url));
    return () => sub.remove();
  }, []);
}

function useNotificationsBoot() {
  useEffect(() => {
    initNotifications().catch(() => undefined);
  }, []);
}

export default function RootLayout() {
  useAuthGate();
  useDeepLinkAuth();
  useNotificationsBoot();
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.bg }}>
      <SafeAreaProvider>
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: colors.bg },
            headerTintColor: colors.text,
            contentStyle: { backgroundColor: colors.bg },
          }}
        >
          <Stack.Screen name="(auth)" options={{ headerShown: false }} />
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen
            name="quest/[id]"
            options={{ presentation: 'modal', title: 'Active Quest' }}
          />
          <Stack.Screen
            name="quest/complete"
            options={{ presentation: 'modal', title: 'Quest Complete', headerShown: false }}
          />
          <Stack.Screen
            name="quest/create"
            options={{ presentation: 'modal', title: 'Create a Quest' }}
          />
          <Stack.Screen name="leaderboard" options={{ title: 'Leaderboard' }} />
        </Stack>
        <XpFlyUp />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
