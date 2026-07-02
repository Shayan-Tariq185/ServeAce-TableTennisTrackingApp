import { Text, View } from 'react-native';

import type { HeadToHeadStats } from '@/lib/headToHead';

function formatStreak(streak: number) {
  if (streak === 0) return 'No streak yet';
  return streak > 0 ? `${streak} win streak` : `${Math.abs(streak)} loss streak`;
}

function formatDate(isoDate: string) {
  return new Date(isoDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function formatDuration(seconds: number | null) {
  if (!seconds) return '—';
  const minutes = Math.floor(seconds / 60);
  return `${minutes}m`;
}

export function HeadToHeadCard({
  stats,
  myName,
  theirName,
}: {
  stats: HeadToHeadStats;
  myName: string;
  theirName: string;
}) {
  if (stats.matchesPlayed === 0) {
    return (
      <View className="rounded-card bg-card p-5">
        <Text className="text-sm text-muted">
          You haven&apos;t played any completed matches against {theirName} yet.
        </Text>
      </View>
    );
  }

  return (
    <View className="rounded-card bg-card p-5">
      <View className="mb-4 flex-row items-center justify-around">
        <View className="items-center">
          <Text className="text-3xl font-bold text-primary">{stats.myWins}</Text>
          <Text className="mt-1 text-xs text-muted">{myName.split(' ')[0]}</Text>
        </View>
        <Text className="text-sm text-muted">vs</Text>
        <View className="items-center">
          <Text className="text-3xl font-bold text-secondary">{stats.theirWins}</Text>
          <Text className="mt-1 text-xs text-muted">{theirName.split(' ')[0]}</Text>
        </View>
      </View>

      <View className="gap-3 border-t border-muted/10 pt-4">
        <View className="flex-row justify-between">
          <Text className="text-sm text-muted">Matches Played</Text>
          <Text className="text-sm font-medium text-white">{stats.matchesPlayed}</Text>
        </View>
        <View className="flex-row justify-between">
          <Text className="text-sm text-muted">Win Rate</Text>
          <Text className="text-sm font-medium text-white">{stats.winPercentage}%</Text>
        </View>
        <View className="flex-row justify-between">
          <Text className="text-sm text-muted">Current Streak</Text>
          <Text className="text-sm font-medium text-white">
            {formatStreak(stats.currentStreak)}
          </Text>
        </View>
        {stats.lastMatch ? (
          <View className="flex-row justify-between">
            <Text className="text-sm text-muted">Last Match</Text>
            <Text className="text-sm font-medium text-white">
              {formatDate(stats.lastMatch.started_at)}
            </Text>
          </View>
        ) : null}
        {stats.largestVictory ? (
          <View className="flex-row justify-between">
            <Text className="text-sm text-muted">Largest Margin</Text>
            <Text className="text-sm font-medium text-white">
              {Math.max(stats.largestVictory.mySetsWon, stats.largestVictory.theirSetsWon)}-
              {Math.min(stats.largestVictory.mySetsWon, stats.largestVictory.theirSetsWon)} sets
            </Text>
          </View>
        ) : null}
        {stats.longestMatch ? (
          <View className="flex-row justify-between">
            <Text className="text-sm text-muted">Longest Match</Text>
            <Text className="text-sm font-medium text-white">
              {formatDuration(stats.longestMatch.duration_seconds)}
            </Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}
