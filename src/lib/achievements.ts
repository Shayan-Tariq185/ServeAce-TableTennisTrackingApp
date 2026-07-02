import { supabase } from '@/lib/supabase';
import { SocialError } from '@/lib/friends';
import type { Achievement, AchievementWithStatus, UnlockedAchievement } from '@/types/achievement';

export async function fetchAchievementCatalog(): Promise<Achievement[]> {
  const { data, error } = await supabase.from('achievements').select('*').order('title');
  if (error) throw new SocialError(error.message);
  return (data ?? []) as Achievement[];
}

export async function fetchUnlockedAchievements(userId: string): Promise<UnlockedAchievement[]> {
  const { data, error } = await supabase
    .from('user_achievements')
    .select('*')
    .eq('user_id', userId);

  if (error) throw new SocialError(error.message);
  return data ?? [];
}

/** Merges the full catalog with a user's unlocks into a single list the UI
 * can render directly — locked achievements included, not just unlocked. */
export async function fetchAchievementsForUser(userId: string): Promise<AchievementWithStatus[]> {
  const [catalog, unlocked] = await Promise.all([
    fetchAchievementCatalog(),
    fetchUnlockedAchievements(userId),
  ]);

  const unlockedByAchievementId = new Map(unlocked.map((u) => [u.achievement_id, u.unlocked_at]));

  return catalog.map((achievement) => ({
    ...achievement,
    isUnlocked: unlockedByAchievementId.has(achievement.id),
    unlockedAt: unlockedByAchievementId.get(achievement.id) ?? null,
  }));
}
