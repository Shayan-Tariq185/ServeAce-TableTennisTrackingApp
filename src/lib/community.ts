import { supabase } from '@/lib/supabase';
import type { Community } from '@/types/community';
import type { Profile } from '@/types/profile';

export class CommunityError extends Error {}

export async function fetchCommunity(communityId: string): Promise<Community | null> {
  const { data, error } = await supabase
    .from('communities')
    .select('*')
    .eq('id', communityId)
    .maybeSingle();

  if (error) throw new CommunityError(error.message);
  return data;
}

export async function fetchCommunityMemberCount(communityId: string): Promise<number> {
  const { count, error } = await supabase
    .from('profiles')
    .select('id', { count: 'exact', head: true })
    .eq('community_id', communityId);

  if (error) throw new CommunityError(error.message);
  return count ?? 0;
}

/**
 * Fetches all members of a community except the current user.
 * Used for the Quick Match opponent picker — community members can play
 * Quick Match with each other without needing a manual friend connection.
 */
export async function fetchCommunityMembers(
  communityId: string,
  excludeUserId: string
): Promise<Profile[]> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('community_id', communityId)
    .neq('id', excludeUserId)
    .order('community_elo', { ascending: false });

  if (error) throw new CommunityError(error.message);
  return (data ?? []) as Profile[];
}

export async function createCommunity(name: string): Promise<string> {
  const { data, error } = await supabase.rpc('create_community', { p_name: name });
  if (error) throw new CommunityError(error.message);
  return data as string;
}

export async function joinCommunity(inviteCode: string): Promise<string> {
  const { data, error } = await supabase.rpc('join_community', {
    p_invite_code: inviteCode.trim().toUpperCase(),
  });
  if (error) throw new CommunityError(error.message);
  return data as string;
}

export async function leaveCommunity(): Promise<void> {
  const { error } = await supabase.rpc('leave_community');
  if (error) throw new CommunityError(error.message);
}
