import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)
  ?.trim()
  .replace(/\/rest\/v1\/?$/i, '')
  .replace(/\/+$/, '');
const supabaseKey = (
  (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined) ||
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)
)?.trim();

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseKey &&
    !supabaseUrl.includes('YOUR_PROJECT_REF') &&
    !supabaseKey.includes('YOUR_SUPABASE')
);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl!, supabaseKey!, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

/**
 * Converts a base64 data URL (compressed JPEG) into a Blob and uploads it
 * to the owner-scoped path `avatars/{userId}/avatar.jpg` in Supabase Storage.
 */
export async function uploadAvatarDataUrl(
  userId: string,
  dataUrl: string
): Promise<string | null> {
  if (!supabase) return null;
  const res = await fetch(dataUrl);
  const blob = await res.blob();
  const path = `${userId}/avatar.jpg`;

  const { error } = await supabase.storage.from('avatars').upload(path, blob, {
    contentType: 'image/jpeg',
    upsert: true,
  });
  if (error) {
    throw error;
  }

  const { data } = supabase.storage.from('avatars').getPublicUrl(path);
  return `${data.publicUrl}?t=${Date.now()}`;
}

/**
 * Uploads a compressed post/round photo to the owner-scoped path
 * `round-photos/{userId}/{timestamp}-{rand}.jpg` in Supabase Storage.
 */
export async function uploadPostPhotoDataUrl(
  userId: string,
  dataUrl: string
): Promise<string | null> {
  if (!supabase) return null;
  const res = await fetch(dataUrl);
  const blob = await res.blob();
  const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.jpg`;

  const { error } = await supabase.storage.from('round-photos').upload(path, blob, {
    contentType: 'image/jpeg',
    upsert: false,
  });
  if (error) {
    throw error;
  }

  const { data } = supabase.storage.from('round-photos').getPublicUrl(path);
  return data.publicUrl;
}
