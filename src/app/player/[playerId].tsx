import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';

import { AchievementGrid } from '@/components/profile/AchievementGrid';
import { HeadToHeadCard } from '@/components/social/HeadToHeadCard';
import { Avatar } from '@/components/ui/Avatar';
import { Colors } from '@/constants/theme';
import { useAchievements } from '@/hooks/useAchievements';
import { useHeadToHead } from '@/hooks/useHeadToHead';
import { useProfile } from '@/hooks/useProfile';
import { fetchCommunity } from '@/lib/community';
import { supabase } from '@/lib/supabase';

function CommunityBadge({ communityId }: { communityId: string }) {
  const { data: community } = useQuery({
    queryKey: ['community', communityId],
    queryFn: () => fetchCommunity(communityId),
    enabled: !!communityId,
  });
  if (!community) return null;
  return (
    <View
      className="mt-1.5 flex-row items-center gap-1 rounded-full px-3 py-1"
      style={{ backgroundColor: Colors.primaryDim }}
    >
      <Text style={{ fontSize: 11 }}>🏓</Text>
      <Text className="text-xs font-semibold" style={{ color: Colors.primary }}>
        {community.name}
      </Text>
    </View>
  );
}

export default function PlayerProfileScreen() {
  const { playerId } = useLocalSearchParams<{ playerId: string }>();
  const { data: myProfile } = useProfile();

  const { data: profile, isLoading: isLoadingProfile } = useQuery({
    queryKey: ['playerProfile', playerId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', playerId)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!playerId,
  });

  const { data: headToHead, isLoading: isLoadingH2H } = useHeadToHead(playerId);
  const { data: achievements, isLoading: isLoadingAchievements } = useAchievements(playerId);

  if (isLoadingProfile || !profile) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator color={Colors.primary} />
      </View>
    );
  }

  const hasPlayerInfo =
    !!profile.dominant_hand ||
    (profile.racket_type === 'readymade' && !!profile.racket_name) ||
    (profile.racket_type === 'custom' &&
      (!!profile.blade_name || !!profile.rubber_red_name || !!profile.rubber_black_name));

  return (
    <ScrollView className="flex-1 bg-background" contentContainerClassName="px-6 pb-12">
      <View className="mb-6 flex-row items-center pt-16">
        <Ionicons name="chevron-back" size={24} color={Colors.text} onPress={() => router.back()} />
      </View>

      <View className="mb-6 items-center">
        <View className="mb-3">
          <Avatar fullName={profile.full_name} avatarUrl={profile.avatar_url} size={80} />
        </View>
        <Text className="text-xl font-bold text-white">{profile.full_name}</Text>
        <Text className="text-sm text-muted">@{profile.username}</Text>
        {profile.community_id ? <CommunityBadge communityId={profile.community_id} /> : null}
      </View>

      <View className="mb-6 flex-row gap-3">
        <View className="flex-1 items-center rounded-card bg-card p-4">
          <Text className="text-2xl font-bold text-primary">{profile.elo_rating}</Text>
          <Text className="mt-1 text-xs text-muted">Elo Rating</Text>
        </View>
        <View className="flex-1 items-center rounded-card bg-card p-4">
          <Text className="text-2xl font-bold text-white">{profile.matches_played}</Text>
          <Text className="mt-1 text-xs text-muted">Matches</Text>
        </View>
        <View className="flex-1 items-center rounded-card bg-card p-4">
          <Text className="text-2xl font-bold text-white">{profile.wins}</Text>
          <Text className="mt-1 text-xs text-muted">Wins</Text>
        </View>
      </View>

      {hasPlayerInfo ? (
        <View className="mb-6 rounded-card bg-card p-4">
          <Text className="mb-3 text-sm font-semibold text-muted">Player Info</Text>
          {profile.dominant_hand ? (
            <View className="mb-2 flex-row justify-between">
              <Text className="text-sm text-muted">Dominant Hand</Text>
              <Text className="text-sm font-medium text-white">
                {profile.dominant_hand === 'left' ? 'Left' : 'Right'}
              </Text>
            </View>
          ) : null}
          {profile.racket_type === 'readymade' && profile.racket_name ? (
            <View className="mb-2 flex-row justify-between">
              <Text className="text-sm text-muted">Racket</Text>
              <Text className="text-sm font-medium text-white">{profile.racket_name}</Text>
            </View>
          ) : null}
          {profile.racket_type === 'custom' ? (
            <>
              {profile.blade_name ? (
                <View className="mb-2 flex-row justify-between">
                  <Text className="text-sm text-muted">Blade</Text>
                  <Text className="text-sm font-medium text-white">{profile.blade_name}</Text>
                </View>
              ) : null}
              {profile.rubber_red_name ? (
                <View className="mb-2 flex-row justify-between">
                  <Text className="text-sm text-muted">Rubber (Red)</Text>
                  <Text className="text-sm font-medium text-white">{profile.rubber_red_name}</Text>
                </View>
              ) : null}
              {profile.rubber_black_name ? (
                <View className="flex-row justify-between">
                  <Text className="text-sm text-muted">Rubber (Black)</Text>
                  <Text className="text-sm font-medium text-white">
                    {profile.rubber_black_name}
                  </Text>
                </View>
              ) : null}
            </>
          ) : null}
        </View>
      ) : null}

      <Text className="mb-3 text-sm font-semibold text-muted">Head-to-Head</Text>
      {isLoadingH2H || !headToHead ? (
        <ActivityIndicator color={Colors.primary} />
      ) : (
        <HeadToHeadCard
          stats={headToHead}
          myName={myProfile?.full_name ?? 'You'}
          theirName={profile.full_name}
        />
      )}

      <Text className="mb-3 mt-6 text-sm font-semibold text-muted">Achievements</Text>
      {isLoadingAchievements || !achievements ? (
        <ActivityIndicator color={Colors.primary} />
      ) : achievements.filter((a) => a.isUnlocked).length === 0 ? (
        <Text className="text-sm text-muted">No achievements unlocked yet.</Text>
      ) : (
        <AchievementGrid achievements={achievements.filter((a) => a.isUnlocked)} />
      )}
    </ScrollView>
  );
}
