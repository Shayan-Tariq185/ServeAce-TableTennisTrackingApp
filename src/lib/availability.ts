import { supabase } from '@/lib/supabase';
import type { Profile } from '@/types/profile';
import { SocialError } from '@/lib/friends';

export async function setAvailability(userId: string, durationMinutes: number) {
  const availableUntil = new Date(Date.now() + durationMinutes * 60_000).toISOString();

  const { error } = await supabase
    .from('profiles')
    .update({
      is_available: true,
      available_until: availableUntil,
    })
    .eq('id', userId);

  if (error) throw new SocialError(error.message);
}

export async function clearAvailability(userId: string) {
  const { error } = await supabase
    .from('profiles')
    .update({ is_available: false, available_until: null })
    .eq('id', userId);

  if (error) throw new SocialError(error.message);
}

/**
 * Fetches available community members — anyone in the same community who
 * is currently marked available and whose availability window hasn't expired.
 * Excludes the current user themselves.
 * Availability now broadcasts to the whole community, not just manually
 * added friends.
 */
export async function fetchAvailableCommunityMembers(
  communityId: string,
  excludeUserId: string
): Promise<Profile[]> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('community_id', communityId)
    .eq('is_available', true)
    .neq('id', excludeUserId);

  if (error) throw new SocialError(error.message);

  const now = Date.now();
  return (data ?? []).filter((profile) => {
    if (!profile.available_until) return true;
    return new Date(profile.available_until).getTime() > now;
  });
}
