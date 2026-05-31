import { Quest } from '../types';

/**
 * Seed quest data for the offline / mock mode.
 * Coordinates are centered around a generic city park so the map screen
 * has visible content even without a real backend. The "demo origin" used
 * by the map fallback view is the centroid of these pins.
 */
export const MOCK_DEMO_ORIGIN = { lat: 43.2389, lng: 76.8897 }; // Almaty city center

export const MOCK_QUESTS: Quest[] = [
  {
    id: 'q_scan_fountain',
    title: 'Scan the Fountain Plaque',
    description:
      'A QR code is hidden on the plaque next to the central fountain. Walk over and scan it to prove you were there.',
    type: 'scan',
    lat: 43.2391,
    lng: 76.8901,
    radius_meters: 30,
    xp_reward: 50,
    difficulty: 'easy',
    chaos_mode: false,
    created_by: null,
    expires_at: null,
  },
  {
    id: 'q_trivia_mural',
    title: 'The Hidden Mural',
    description: 'Find the rooftop mural and answer: what year was it painted?',
    type: 'trivia',
    lat: 43.2402,
    lng: 76.8880,
    radius_meters: 50,
    xp_reward: 100,
    difficulty: 'medium',
    chaos_mode: false,
    created_by: null,
    expires_at: null,
    prompt: 'What year was the rooftop mural painted? (4 digits)',
    answer: '2019',
  },
  {
    id: 'q_photo_skyline',
    title: 'Skyline Snap',
    description: 'Take a clean photo of the city skyline from the lookout point.',
    type: 'photo',
    lat: 43.2378,
    lng: 76.8912,
    radius_meters: 50,
    xp_reward: 150,
    difficulty: 'medium',
    chaos_mode: false,
    created_by: null,
    expires_at: null,
  },
  {
    id: 'q_puzzle_clocktower',
    title: 'Clocktower Cipher',
    description:
      'The clocktower has a riddle engraved on its base. Read it carefully — the answer is hidden in plain sight.',
    type: 'puzzle',
    lat: 43.2410,
    lng: 76.8920,
    radius_meters: 40,
    xp_reward: 200,
    difficulty: 'hard',
    chaos_mode: false,
    created_by: null,
    expires_at: null,
    prompt: 'What is the answer carved beneath the clock face?',
    answer: 'TIME',
  },
  {
    id: 'q_social_stranger',
    title: 'Have you heard of the Elder Scrolls?',
    description:
      'Say the exact phrase "Have you heard of the Elder Scrolls?" to a real person and get them to respond. Photo proof required.',
    type: 'social',
    lat: 43.2395,
    lng: 76.8865,
    radius_meters: 60,
    xp_reward: 250,
    difficulty: 'hard',
    chaos_mode: true,
    created_by: null,
    expires_at: null,
  },
  {
    id: 'q_chaos_mime',
    title: 'The Mime Quest',
    description:
      'Stand completely still at the city fountain for 60 seconds. Phone timer verifies it. Passersby will be confused.',
    type: 'puzzle',
    lat: 43.2391,
    lng: 76.8901,
    radius_meters: 30,
    xp_reward: 200,
    difficulty: 'hard',
    chaos_mode: true,
    created_by: null,
    expires_at: null,
  },
  {
    id: 'q_chaos_invisible_walk',
    title: 'The Invisible Walk',
    description:
      'Walk from this pin to the next one as slowly as humanly possible. Under 0.5 km/h for the full route = complete.',
    type: 'puzzle',
    lat: 43.2386,
    lng: 76.8895,
    radius_meters: 50,
    xp_reward: 200,
    difficulty: 'hard',
    chaos_mode: true,
    created_by: null,
    expires_at: null,
  },
  {
    id: 'q_boss_summer',
    title: 'BOSS — Summer Series Finale',
    description:
      'Multi-step epic. Unlocked after completing 5 quests nearby. Find all three landmarks and the secret passphrase.',
    type: 'boss',
    lat: 43.2400,
    lng: 76.8905,
    radius_meters: 100,
    xp_reward: 1000,
    difficulty: 'legendary',
    chaos_mode: false,
    created_by: null,
    expires_at: null,
    prompt: 'Speak, friend, and enter. What is the passphrase?',
    answer: 'MELLON',
  },
];

/**
 * Funny leaderboard names used in mock mode + as demo-day seeds.
 */
export const MOCK_LEADERBOARD = [
  { username: 'doge_walker_42', xp: 18_420, city: 'Almaty' },
  { username: 'street_sensei', xp: 12_310, city: 'Almaty' },
  { username: 'mime_overlord', xp: 9_840, city: 'Almaty' },
  { username: 'pull_up_paladin', xp: 7_600, city: 'Almaty' },
  { username: 'elder_scrolls_NPC', xp: 6_125, city: 'Almaty' },
  { username: 'cs_fountain_lord', xp: 4_980, city: 'Almaty' },
  { username: 'quietly_unhinged', xp: 3_300, city: 'Almaty' },
  { username: 'slowest_walker', xp: 2_100, city: 'Almaty' },
];
