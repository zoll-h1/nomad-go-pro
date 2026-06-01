import 'react-native-gesture-handler';
import React, { useEffect } from 'react';
import { LogBox } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import * as Linking from 'expo-linking';
import { colors } from '../src/theme';
import { XpFlyUp } from '../src/components/profile/XpFlyUp';
import { ToastProvider } from '../src/components/ui/Toast';
import { supabase } from '../src/lib/supabase';
import { hasSupabase } from '../src/lib/env';
import { initNotifications } from '../src/lib/notifications';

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

// Expo Go logs push-token warnings we cannot fix without a dev build.
LogBox.ignoreLogs(['expo-notifications', 'Push notifications']);

function useNotificationsBoot() {
  useEffect(() => {
    initNotifications().catch(() => undefined);
  }, []);
}

export default function RootLayout() {
  useDeepLinkAuth();
  useNotificationsBoot();

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.bg }}>
      <SafeAreaProvider>
        <ToastProvider>
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: colors.bg },
            headerTintColor: colors.text,
            contentStyle: { backgroundColor: colors.bg },
          }}
        />
        <XpFlyUp />
        </ToastProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
