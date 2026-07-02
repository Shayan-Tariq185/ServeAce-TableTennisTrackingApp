import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { RankBadge } from '@/components/leaderboard/RankBadge';
import { Avatar } from '@/components/ui/Avatar';
import { PressableScale } from '@/components/ui/PressableScale';
import type { LeaderboardEntry } from '@/lib/leaderboard';

export function LeaderboardRow({
  entry,
  isCurrentUser,
  useCommunityElo = false,
}: {
  entry: LeaderboardEntry;
  isCurrentUser: boolean;
  useCommunityElo?: boolean;
}) {
  const displayElo = useCommunityElo ? entry.community_elo : entry.elo_rating;
  return (
    <PressableScale
      onPress={() => !isCurrentUser && router.push(`/player/${entry.id}`)}
      scaleTo={0.98}
      className={`flex-row items-center rounded-card p-3 ${
        isCurrentUser ? 'border border-primary/40 bg-primary-dim' : 'bg-surface'
      }`}
    >
      <RankBadge rank={entry.rank} />

      <View className="ml-2">
        <Avatar fullName={entry.full_name} avatarUrl={entry.avatar_url} size={40} />
      </View>

      <View className="ml-3 flex-1">
        <Text className="text-base font-semibold text-text" numberOfLines={1}>
          {isCurrentUser ? 'You' : entry.full_name}
        </Text>
        <Text className="text-xs text-text-secondary" numberOfLines={1}>
          @{entry.username} · {entry.matches_played} matches
        </Text>
      </View>

      <Text className="text-lg font-bold text-primary">{displayElo}</Text>
    </PressableScale>
  );
}
