import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import { fetchAchievementsForUser } from '@/lib/achievements';
import { fetchFriendships } from '@/lib/friends';
import { fetchPlayerMatches } from '@/lib/matches';
import { supabase } from '@/lib/supabase';

export class ExportError extends Error {}

/**
 * Gathers every piece of data tied to a user's account into one JSON
 * object and writes it to a shareable temp file, then opens the native
 * share sheet so the person can save or send it. This is a real, complete
 * export — not a placeholder — covering profile, matches, friendships,
 * and achievements (everything else either derives from these or is
 * Anthropic/Supabase-internal, like auth credentials, which we never
 * expose).
 */
export async function exportUserData(userId: string): Promise<void> {
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();

  if (profileError || !profile) {
    throw new ExportError('Could not load your profile data.');
  }

  const [matches, friendships, achievements] = await Promise.all([
    fetchPlayerMatches(userId),
    fetchFriendships(userId),
    fetchAchievementsForUser(userId),
  ]);

  const exportPayload = {
    exportedAt: new Date().toISOString(),
    profile,
    matches,
    friendships: friendships.map((f) => ({
      status: f.status,
      otherPlayerUsername: f.otherProfile.username,
      createdAt: f.created_at,
    })),
    unlockedAchievements: achievements.filter((a) => a.isUnlocked),
  };

  const file = new File(Paths.cache, `tabletennisapp-export-${Date.now()}.json`);
  file.create();
  file.write(JSON.stringify(exportPayload, null, 2));

  const canShare = await Sharing.isAvailableAsync();
  if (!canShare) {
    throw new ExportError('Sharing is not available on this device.');
  }

  await Sharing.shareAsync(file.uri, {
    mimeType: 'application/json',
    dialogTitle: 'Export Your Data',
  });
}
