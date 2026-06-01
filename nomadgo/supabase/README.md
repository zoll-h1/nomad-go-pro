# NomadGo Supabase artifacts

These migrations are **architecture artifacts** — they're committed so the
demo story holds, but the 1-day MVP runs on the in-memory mock store in
`src/mocks/quests.ts` and never touches Supabase.

When you want to wire the real backend (Tier 2):

```bash
npx supabase init
npx supabase db push
psql "$SUPABASE_DB_URL" -f supabase/seed.sql
```

Then drop these into your `.env` and the data layer in
[`src/lib/data.ts`](../src/lib/data.ts) automatically switches to RPC:

```
EXPO_PUBLIC_SUPABASE_URL=https://yourproject.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=ey...
```

## File map

| File                              | What it builds                                                  |
| --------------------------------- | --------------------------------------------------------------- |
| `migrations/001_schema.sql`       | profiles, quests, quest_completions, active_quests, badges (+ PostGIS) |
| `migrations/002_rls.sql`          | Row-Level Security policies                                     |
| `migrations/003_functions.sql`    | The six RPCs from doc Section 7.1                               |
| `migrations/004_triggers.sql`     | Level-up + badge award triggers, boss unlock view               |
| `migrations/005_views.sql`        | Materialized leaderboard_view, refresh trigger                  |
| `migrations/006_week2.sql`        | Teams, expiry, seasonal events, social feed (Week-2)            |
| `seed.sql`                        | Badge definitions + 20 real quests around Almaty                |
