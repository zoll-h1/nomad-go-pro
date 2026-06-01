/**
 * Supabase Storage wrapper used for quest proof artifacts (photos, videos,
 * social check-ins). When Supabase isn't configured, we still return a fake
 * URI so the rest of the completion flow can complete in mock mode.
 *
 * Bucket used: `quest-proof` (must exist + be writable by authenticated users).
 *
 * Folder layout:
 *   quest-proof/<userId>/<questId>/<timestamp>.<ext>
 */
import * as FileSystem from 'expo-file-system/legacy';
import { Platform } from 'react-native';
import { hasSupabase } from './env';
import { supabase } from './supabase';

const BUCKET = 'quest-proof';

function inferExt(uri: string, kind: 'photo' | 'video'): string {
  const m = uri.match(/\.([a-z0-9]+)(?:\?|$)/i);
  if (m) return m[1].toLowerCase();
  return kind === 'photo' ? 'jpg' : 'mp4';
}

function inferMime(ext: string, kind: 'photo' | 'video'): string {
  if (kind === 'photo') {
    if (ext === 'png') return 'image/png';
    if (ext === 'heic') return 'image/heic';
    return 'image/jpeg';
  }
  if (ext === 'mov') return 'video/quicktime';
  return 'video/mp4';
}

async function readBase64(uri: string): Promise<Uint8Array> {
  const base64 = await FileSystem.readAsStringAsync(uri, {
    encoding: FileSystem.EncodingType.Base64,
  });
  const binary = globalThis.atob ? globalThis.atob(base64) : Buffer.from(base64, 'base64').toString('binary');
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

export interface UploadResult {
  url: string;
  path: string;
  mock: boolean;
}

export async function uploadProof(params: {
  userId: string;
  questId: string;
  uri: string;
  kind: 'photo' | 'video';
}): Promise<UploadResult> {
  const ext = inferExt(params.uri, params.kind);
  const path = `${params.userId}/${params.questId}/${Date.now()}.${ext}`;
  if (!hasSupabase) {
    // No backend — return the local URI so the rest of the flow can render it
    // (e.g. show a thumbnail on the complete screen).
    return { url: params.uri, path, mock: true };
  }
  try {
    let body: ArrayBuffer | Uint8Array | Blob;
    if (Platform.OS === 'web') {
      const resp = await fetch(params.uri);
      body = await resp.blob();
    } else {
      body = await readBase64(params.uri);
    }
    const { error } = await supabase.storage
      .from(BUCKET)
      .upload(path, body, {
        contentType: inferMime(ext, params.kind),
        upsert: false,
      });
    if (error) {
      // eslint-disable-next-line no-console
      console.warn('[storage] upload failed', error.message);
      return { url: params.uri, path, mock: true };
    }
    const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
    return { url: data.publicUrl, path, mock: false };
  } catch (e) {
    // eslint-disable-next-line no-console
    console.warn('[storage] upload threw', e);
    return { url: params.uri, path, mock: true };
  }
}

/**
 * Record an off-the-honor-system social proof submission. Stored as a row in
 * `quest_completions` with status `pending_review` via the data layer, but we
 * use a dedicated table when one exists. For Tier-3 we keep it lightweight:
 * insert into `social_proofs` if the table is present, else log to console.
 */
export async function recordSocialProof(params: {
  userId: string;
  questId: string;
  proofUrl: string | null;
  honorChecked: boolean;
  caption?: string;
}): Promise<{ id: string; status: 'pending_review' | 'mock' }> {
  if (!hasSupabase) {
    return { id: `mock_${Date.now()}`, status: 'mock' };
  }
  const { data, error } = await supabase
    .from('social_proofs')
    .insert({
      user_id: params.userId,
      quest_id: params.questId,
      proof_url: params.proofUrl,
      honor_checked: params.honorChecked,
      caption: params.caption ?? null,
      status: 'pending_review',
    })
    .select('id, status')
    .maybeSingle();
  if (error || !data) {
    // eslint-disable-next-line no-console
    console.warn('[storage] social proof insert failed', error?.message);
    return { id: `mock_${Date.now()}`, status: 'mock' };
  }
  return { id: data.id as string, status: 'pending_review' };
}
