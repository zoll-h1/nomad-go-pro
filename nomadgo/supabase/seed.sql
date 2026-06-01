-- Seed data for NomadGo. Run after migrations 001-005.
-- Uses real-ish coords around Almaty's Panfilov Park / Republic Square.

insert into badge_definitions (type, title, description, emoji) values
  ('first_quest',     'First Steps',         'Complete your first quest.',                  'FIRST'),
  ('streak_7',        'Week-Long Warrior',   'Maintain a 7-day quest streak.',              'WK7'),
  ('streak_14',       'Two-Week Titan',      'Maintain a 14-day quest streak.',             'WK14'),
  ('chaos_master',    'Chaos Master',        'Complete 5 chaos quests.',                    'CHAOS'),
  ('photo_pro',       'Photo Pro',           'Complete 10 photo quests.',                   'PHOTO'),
  ('puzzle_sage',     'Puzzle Sage',         'Complete 10 puzzle quests.',                  'PUZL'),
  ('social_butterfly','Social Butterfly',    'Complete 5 social quests.',                   'SOCI'),
  ('boss_slayer',     'Boss Slayer',         'Defeat your first Boss Quest.',               'BOSS'),
  ('urban_scout',     'Urban Scout',         'Reach Level 5.',                              'L5'),
  ('city_hunter',     'City Hunter',         'Reach Level 10.',                             'L10'),
  ('district_legend', 'District Legend',     'Reach Level 20.',                             'L20')
  on conflict (type) do nothing;

-- 20 real quests around Almaty city center.
insert into quests (title, description, type, lat, lng, radius_meters, xp_reward, difficulty, chaos_mode, prompt, answer)
values
  ('Scan the Fountain Plaque', 'A QR is hidden on the plaque next to the central fountain.',           'scan',   43.2391, 76.8901, 30,  50,  'easy',      false, null, null),
  ('The Hidden Mural',         'Find the rooftop mural and answer: what year was it painted?',         'trivia', 43.2402, 76.8880, 50,  100, 'medium',    false, 'Year painted?',                '2019'),
  ('Skyline Snap',             'Take a clean photo of the skyline from the lookout point.',            'photo',  43.2378, 76.8912, 50,  150, 'medium',    false, null, null),
  ('Clocktower Cipher',        'The clocktower has a riddle engraved at its base.',                    'puzzle', 43.2410, 76.8920, 40,  200, 'hard',      false, 'What word is carved beneath the clock?', 'TIME'),
  ('Have you heard of the Elder Scrolls?', 'Say the phrase to a stranger. Photo proof required.',     'social', 43.2395, 76.8865, 60,  250, 'hard',      true,  null, null),
  ('Boss: Summer Series Finale','Find all three landmarks and speak the passphrase.',                  'boss',   43.2400, 76.8905, 100, 1000,'legendary', false, 'Speak, friend, and enter.', 'MELLON'),
  ('The Mime Quest',           'Stand still at the fountain for 60 seconds. Timer verifies.',         'puzzle', 43.2391, 76.8901, 30,  200, 'hard',      true,  null, null),
  ('The Invisible Walk',       'Walk between two pins under 0.5 km/h. GPS verifies.',                  'puzzle', 43.2386, 76.8895, 50,  200, 'hard',      true,  null, null),
  ('The Reverse Quest',        'Walk the route backwards. Rear camera proof.',                         'puzzle', 43.2415, 76.8870, 50,  200, 'hard',      true,  null, null),
  ('The Calisthenics Drop',    'Do a muscle-up at the nearest outdoor bar. Selfie video.',             'social', 43.2425, 76.8855, 50,  500, 'hard',      true,  null, null),
  ('Library Boss Room',        'Enter the central library and find the oldest manuscript on display.', 'trivia', 43.2444, 76.9485, 40,  150, 'medium',    false, 'Manuscript century?', '14'),
  ('CS Department Fountain',   'Solve a recursion puzzle on the bench next to the CS fountain.',       'puzzle', 43.2230, 76.9510, 30,  200, 'hard',      false, 'fib(10) = ?', '55'),
  ('Pull-Up Park',             'Do 20 pull-ups at the outdoor bars near the park.',                    'social', 43.2305, 76.9120, 60,  250, 'hard',      false, null, null),
  ('Coffee Shop Cipher',       'Find the QR taped under a table at the central cafe.',                 'scan',   43.2385, 76.9450, 30,  50,  'easy',      false, null, null),
  ('Street Art Hunt',          'Photograph any three murals on the same street.',                      'photo',  43.2510, 76.9180, 80,  150, 'medium',    false, null, null),
  ('Gym Power-Up',             'Check in at the gym power-up zone.',                                   'scan',   43.2520, 76.9300, 30,  50,  'easy',      false, null, null),
  ('Tourist Trivia',           'Stand by the monument and identify it from the inscription.',          'trivia', 43.2447, 76.9510, 40,  100, 'medium',    false, 'Year monument erected?', '1995'),
  ('Night Market Run',         'Photograph the most chaotic food stall after sunset.',                 'photo',  43.2335, 76.9560, 60,  150, 'medium',    true,  null, null),
  ('Ramadan Lantern Hunt',     'Find five lit lanterns and photograph them.',                          'photo',  43.2380, 76.9450, 80,  150, 'medium',    false, null, null),
  ('Exam Week Sanity Check',   'Sit on the library steps and breathe for 60 seconds.',                 'puzzle', 43.2451, 76.9483, 30,  100, 'medium',    true,  null, null);

-- 8 funny fake leaderboard profiles (manually inserted since these are not
-- real auth users, so we use synthetic UUIDs).
-- NOTE: profiles.id is FK to auth.users(id). For the demo seed you can
--   (a) temporarily drop the FK,
--   (b) create matching auth.users rows via the Supabase admin API,
--   (c) or insert into a dedicated `fake_profiles` table and union it
--       into the leaderboard view.
-- The Tier-1 mobile app reads from src/mocks/quests.ts so this is purely
-- for the database story.

-- create extension if not exists pgcrypto;
-- insert into profiles (id, username, xp, level, streak, city)
-- values
--   ('11111111-1111-1111-1111-111111111111', 'doge_walker_42',     18420, 27, 3, 'Almaty'),
--   ('22222222-2222-2222-2222-222222222222', 'street_sensei',      12310, 22, 5, 'Almaty'),
--   ('33333333-3333-3333-3333-333333333333', 'mime_overlord',       9840, 19, 2, 'Almaty'),
--   ('44444444-4444-4444-4444-444444444444', 'pull_up_paladin',     7600, 16, 8, 'Almaty'),
--   ('55555555-5555-5555-5555-555555555555', 'elder_scrolls_NPC',   6125, 14, 1, 'Almaty'),
--   ('66666666-6666-6666-6666-666666666666', 'cs_fountain_lord',    4980, 11, 4, 'Almaty'),
--   ('77777777-7777-7777-7777-777777777777', 'quietly_unhinged',    3300, 8,  0, 'Almaty'),
--   ('88888888-8888-8888-8888-888888888888', 'slowest_walker',      2100, 6,  6, 'Almaty')
-- on conflict do nothing;
