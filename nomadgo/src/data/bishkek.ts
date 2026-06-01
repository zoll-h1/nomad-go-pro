/** Bishkek, Kyrgyzstan — sole playable city for the current build. */
export const BISHKEK_CENTER = { lat: 42.8746, lng: 74.5698 };

export const BISHKEK_BOUNDS = {
  minLat: 42.82,
  maxLat: 42.92,
  minLng: 74.48,
  maxLng: 74.68,
};

export const BISHKEK_DEFAULT_ZOOM = 14.2;
export const BISHKEK_DEFAULT_PITCH = 52;
export const BISHKEK_DEFAULT_BEARING = 28;

/** @deprecated Use BISHKEK_CENTER */
export const MOCK_DEMO_ORIGIN = BISHKEK_CENTER;

export const BISHKEK_LANDMARKS = [
  { id: 'ala_too', name: 'Ala-Too Square', lat: 42.8758, lng: 74.6034 },
  { id: 'osh_bazaar', name: 'Osh Bazaar', lat: 42.8742, lng: 74.5693 },
  { id: 'opera', name: 'National Opera', lat: 42.8765, lng: 74.6098 },
  { id: 'panfilov', name: 'Panfilov Park', lat: 42.8779, lng: 74.6012 },
  { id: 'erkindik', name: 'Erkindik Boulevard', lat: 42.8701, lng: 74.6105 },
  { id: 'victory', name: 'Victory Square', lat: 42.8665, lng: 74.6021 },
  { id: 'oak_park', name: 'Oak Park', lat: 42.8798, lng: 74.6075 },
  { id: 'manas', name: 'Manas Statue', lat: 42.8731, lng: 74.5952 },
] as const;
