/**
 * Anthropic-powered quest generator (Week 2, Phase 13).
 *
 * Uses fetch() against the Claude messages API. The API key comes from
 * `EXPO_PUBLIC_ANTHROPIC_API_KEY`. NOTE: inlining an API key into the JS bundle
 * is fine for an internal admin tool, NOT for production end-users. The real
 * production path is to proxy these calls through a Supabase Edge Function so
 * the secret stays server-side. The plan document calls this out.
 *
 * In mock mode (no key) we deterministically generate three stylistically
 * varied placeholder quests so the screen still demos cleanly.
 */
import { env, hasAnthropic } from './env';
import { QuestType, QuestDifficulty, QUEST_DIFFICULTY_BY_TYPE, QUEST_XP } from '../types';
import { CreateQuestInput } from './data';

export interface AiQuestRequest {
  lat: number;
  lng: number;
  city: string;
  /** Free-text vibe / style — "spooky", "fitness", "scavenger hunt", "exam-week chaos", etc. */
  style: string;
  /** Optional preferred quest type. When omitted the AI picks. */
  type?: QuestType;
  count?: number;
}

export interface AiQuestDraft extends CreateQuestInput {
  rationale?: string;
}

const MODEL = 'claude-3-5-sonnet-latest';

const SYSTEM_PROMPT = `You are NomadGo, an AI that designs short, playful, location-based street quests for a city RPG.
Output ONLY a JSON array of quest drafts, no prose, no markdown fences.
Each draft must match the schema:
{
  "title": string,        // < 60 chars
  "description": string,  // 1-2 short sentences
  "type": "scan" | "trivia" | "photo" | "puzzle" | "social" | "boss",
  "prompt": string|null,  // required for trivia, puzzle, boss
  "answer": string|null,  // required for trivia, puzzle, boss; UPPERCASE
  "chaos": boolean,
  "rationale": string     // 1 line, why this quest fits
}
Tone: clever, slightly mischievous, never dangerous, never targeting strangers without consent.
Difficulty should be implied by the type (scan=easy, trivia/photo=medium, puzzle/social=hard, boss=legendary).`;

function buildUserPrompt(req: AiQuestRequest): string {
  const count = req.count ?? 3;
  return `Generate ${count} quest drafts for player in ${req.city} at coords (${req.lat.toFixed(4)}, ${req.lng.toFixed(4)}).
Style/vibe: "${req.style}".
${req.type ? `Preferred type: ${req.type}.` : 'Mix the types — at least one trivia and one chaos quest if it fits.'}
Respond with the JSON array only.`;
}

function mockDrafts(req: AiQuestRequest): AiQuestDraft[] {
  const count = req.count ?? 3;
  const styles = req.style.split(/[\s,]+/).filter(Boolean);
  const styleTag = styles[0] ?? 'street';
  const base: Array<Partial<AiQuestDraft> & { type: QuestType; rationale: string }> = [
    {
      title: `Find the ${styleTag} mural`,
      description: 'Wander two blocks until you spot the freshest mural on a side wall. Snap a photo from across the street.',
      type: 'photo',
      chaos: false,
      rationale: `Photo quests showcase ${req.city}'s street art and need almost no setup.`,
    },
    {
      title: `${styleTag.toUpperCase()} trivia at the square`,
      description: `Answer a local-knowledge question about ${req.city}.`,
      type: 'trivia',
      prompt: `What is the most photographed landmark within 200m of (${req.lat.toFixed(2)}, ${req.lng.toFixed(2)})?`,
      answer: 'FOUNTAIN',
      chaos: false,
      rationale: 'Trivia quests teach players something about the neighborhood.',
    },
    {
      title: `Slow-walk the alley`,
      description: 'Walk a 100m stretch of the nearest alley at a pace under 0.5 km/h. People will stare. That is the point.',
      type: 'puzzle',
      prompt: 'Time taken in seconds?',
      answer: '720',
      chaos: true,
      rationale: 'Chaos puzzle: weird but harmless. Fits the joke-quest brief.',
    },
  ];
  return base.slice(0, count).map((d) => ({
    title: d.title!,
    description: d.description!,
    type: d.type,
    lat: req.lat,
    lng: req.lng,
    chaos: d.chaos,
    prompt: d.prompt ?? null,
    answer: d.answer ?? null,
    xp: QUEST_XP[d.type],
    difficulty: QUEST_DIFFICULTY_BY_TYPE[d.type],
    rationale: d.rationale,
  }));
}

interface RawDraft {
  title: string;
  description: string;
  type: QuestType;
  prompt: string | null;
  answer: string | null;
  chaos: boolean;
  rationale?: string;
}

function parseDrafts(raw: string): RawDraft[] {
  // Be defensive — Claude may wrap in ```json fences even when told not to.
  const cleaned = raw
    .replace(/```json/g, '')
    .replace(/```/g, '')
    .trim();
  const start = cleaned.indexOf('[');
  const end = cleaned.lastIndexOf(']');
  if (start < 0 || end < 0) throw new Error('No JSON array in response.');
  const parsed: unknown = JSON.parse(cleaned.slice(start, end + 1));
  if (!Array.isArray(parsed)) throw new Error('Expected an array of drafts.');
  return parsed.filter((x): x is RawDraft => {
    return !!x && typeof x === 'object' && 'title' in x && 'type' in x;
  });
}

export async function generateQuestDrafts(req: AiQuestRequest): Promise<AiQuestDraft[]> {
  if (!hasAnthropic) {
    return mockDrafts(req);
  }
  try {
    const resp = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': env.anthropicApiKey!,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 1200,
        system: SYSTEM_PROMPT,
        messages: [{ role: 'user', content: buildUserPrompt(req) }],
      }),
    });
    if (!resp.ok) {
      throw new Error(`Anthropic ${resp.status}: ${await resp.text()}`);
    }
    type Msg = { content?: Array<{ type: string; text?: string }> };
    const data = (await resp.json()) as Msg;
    const text = data.content?.find((c) => c.type === 'text')?.text ?? '';
    const raw = parseDrafts(text);
    return raw.map((r) => ({
      title: r.title.slice(0, 80),
      description: r.description,
      type: r.type,
      lat: req.lat,
      lng: req.lng,
      chaos: !!r.chaos,
      prompt: r.prompt,
      answer: r.answer,
      xp: QUEST_XP[r.type] as number | undefined,
      difficulty: QUEST_DIFFICULTY_BY_TYPE[r.type] as QuestDifficulty | undefined,
      rationale: r.rationale,
    }));
  } catch (e) {
    // Fail soft: log and fall back to mock drafts so the screen still works.
    // eslint-disable-next-line no-console
    console.warn('[ai] generation failed; using mock drafts', e);
    return mockDrafts(req);
  }
}
