import { ExpoConfig, ConfigContext } from 'expo/config';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'NomadGo',
  slug: 'nomadgo',
  version: '0.1.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  scheme: 'nomadgo',
  userInterfaceStyle: 'automatic',
  splash: {
    image: './assets/splash.png',
    resizeMode: 'contain',
    backgroundColor: '#0B1020',
  },
  assetBundlePatterns: ['**/*'],
  ios: {
    supportsTablet: true,
    bundleIdentifier: 'com.nomadgo.app',
    infoPlist: {
      NSLocationWhenInUseUsageDescription:
        'NomadGo uses your location to discover quests nearby and verify quest completion.',
      NSLocationAlwaysAndWhenInUseUsageDescription:
        'NomadGo uses your location in the background only while a quest is active.',
      NSCameraUsageDescription:
        'NomadGo uses the camera to scan quest QR codes and take photo proof of completion.',
      NSPhotoLibraryUsageDescription:
        'NomadGo needs access to your photos so you can submit photo proof for quests.',
      NSMicrophoneUsageDescription:
        'NomadGo uses the microphone for short proof videos on calisthenics quests.',
    },
  },
  android: {
    package: 'com.nomadgo.app',
    adaptiveIcon: {
      foregroundImage: './assets/adaptive-icon.png',
      backgroundColor: '#0B1020',
    },
    permissions: [
      'ACCESS_COARSE_LOCATION',
      'ACCESS_FINE_LOCATION',
      'CAMERA',
      'RECORD_AUDIO',
    ],
  },
  web: {
    bundler: 'metro',
    favicon: './assets/favicon.png',
  },
  plugins: [
    'expo-router',
    'expo-location',
    [
      'expo-camera',
      {
        cameraPermission: 'Allow NomadGo to access your camera for scan and photo quests.',
        microphonePermission: 'Allow NomadGo to record short proof videos for quests.',
        recordAudioAndroid: true,
      },
    ],
    'expo-image-picker',
    'expo-notifications',
    'expo-secure-store',
    [
      '@rnmapbox/maps',
      {
        // The secret "downloads:read" Mapbox token used at native build time
        // to fetch the iOS pods / Android SDK. The runtime token comes from
        // EXPO_PUBLIC_MAPBOX_TOKEN inside MapboxMap.tsx.
        RNMapboxMapsDownloadToken: process.env.MAPBOX_DOWNLOAD_TOKEN ?? '',
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
  },
  extra: {
    supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL,
    supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
    mapboxToken: process.env.EXPO_PUBLIC_MAPBOX_TOKEN,
    anthropicApiKey: process.env.EXPO_PUBLIC_ANTHROPIC_API_KEY,
  },
});
