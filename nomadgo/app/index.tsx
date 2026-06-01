import { Redirect } from 'expo-router';
import { useSettingsStore } from '../src/stores/settingsStore';

/**
 * App entry: send new players to onboarding, returning players to the map.
 * Declarative Redirect avoids "navigate before Root Layout mounted" errors.
 */
export default function Index() {
  const hasCompletedOnboarding = useSettingsStore((s) => s.hasCompletedOnboarding);

  if (hasCompletedOnboarding) {
    return <Redirect href="/(tabs)" />;
  }

  return <Redirect href="/(auth)/onboarding" />;
}
