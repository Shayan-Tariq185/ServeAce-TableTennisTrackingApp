import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';

import { AchievementGrid } from '@/components/profile/AchievementGrid';
import { MonthlyActivityChart } from '@/components/charts/MonthlyActivityChart';
import { RatingHistoryChart } from '@/components/charts/RatingHistoryChart';
import { Avatar } from '@/components/ui/Avatar';
import { Colors } from '@/constants/theme';
import { useAchievements } from '@/hooks/useAchievements';
import { useCommunity } from '@/hooks/useCommunity';
import { useProfile } from '@/hooks/useProfile';
import { useStatistics } from '@/hooks/useStatistics';
import { MATCH_FORMAT_LABELS } from '@/types/match';

function formatDuration(seconds: number | null) {
  if (!seconds) return '—';
  const minutes = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${minutes}m ${secs}s`;
}

export default function ProfileScreen() {
  const { data: profile, isLoading: isLoadingProfile } = useProfile();
  const { data: stats, isLoading: isLoadingStats } = useStatistics();
  const { data: achievements, isLoading: isLoadingAchievements } = useAchievements();
  const { data: community } = useCommunity();

  if (isLoadingProfile || !profile) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator color={Colors.primary} />
      </View>
    );
  }

  const winRate =
    profile.matches_played > 0 ? Math.round((profile.wins / profile.matches_played) * 100) : 0;

  const hasPlayerInfo =
    !!profile.dominant_hand ||
    (profile.racket_type === 'readymade' && !!profile.racket_name) ||
    (profile.racket_type === 'custom' &&
      (!!profile.blade_name || !!profile.rubber_red_name || !!profile.rubber_black_name));

  return (
    <ScrollView className="flex-1 bg-background" contentContainerClassName="px-6 pb-12">
      <View className="mb-6 flex-row items-center justify-between pt-16">
        <View style={{ width: 24 }} />
        <View className="items-center">
          <Pressable onPress={() => router.push('/edit-profile')} className="mb-3">
            <Avatar fullName={profile.full_name} avatarUrl={profile.avatar_url} size={80} />
            <View className="absolute bottom-0 right-0 h-7 w-7 items-center justify-center rounded-full border-2 border-background bg-card">
              <Ionicons name="pencil" size={14} color={Colors.text} />
            </View>
          </Pressable>
          <Text className="text-xl font-bold text-white">{profile.full_name}</Text>
          <Text className="text-sm text-muted">@{profile.username}</Text>
          {community ? (
            <Pressable
              onPress={() => router.push('/community/detail')}
              className="mt-1.5 flex-row items-center gap-1 rounded-full px-3 py-1"
              style={{ backgroundColor: Colors.primaryDim }}
            >
              <Text style={{ fontSize: 11 }}>🏓</Text>
              <Text className="text-xs font-semibold" style={{ color: Colors.primary }}>
                {community.name}
              </Text>
            </Pressable>
          ) : null}
        </View>
        <Pressable onPress={() => router.push('/settings')}>
          <Ionicons name="settings-outline" size={24} color={Colors.text} />
        </Pressable>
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
          <Text className="text-2xl font-bold text-secondary">{winRate}%</Text>
          <Text className="mt-1 text-xs text-muted">Win Rate</Text>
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

      <Text className="mb-3 text-sm font-semibold text-muted">Statistics</Text>

      {isLoadingStats || !stats ? (
        <ActivityIndicator color={Colors.primary} className="my-6" />
      ) : (
        <>
          <View className="mb-4 rounded-card bg-card p-5">
            <Text className="mb-3 text-sm font-semibold text-white">Rating History</Text>
            <RatingHistoryChart data={stats.ratingHistory} />
          </View>

          <View className="mb-4 rounded-card bg-card p-5">
            <Text className="mb-3 text-sm font-semibold text-white">Record by Format</Text>
            {(['bo1', 'bo3', 'bo5'] as const).map((format, index) => {
              const record = stats.recordsByFormat[format];
              return (
                <View
                  key={format}
                  className={`flex-row items-center justify-between ${index < 2 ? 'mb-2' : ''}`}
                >
                  <Text className="text-sm text-muted">{MATCH_FORMAT_LABELS[format]}</Text>
                  {record.played === 0 ? (
                    <Text className="text-sm text-muted">No matches yet</Text>
                  ) : (
                    <Text className="text-sm font-medium text-white">
                      {record.played} played · {record.wins}W {record.losses}L
                    </Text>
                  )}
                </View>
              );
            })}
          </View>

          <View className="mb-4 rounded-card bg-card p-5">
            <Text className="mb-3 text-sm font-semibold text-white">Monthly Activity</Text>
            <MonthlyActivityChart data={stats.monthlyActivity} />
          </View>

          <View className="mb-4 flex-row gap-3">
            <View className="flex-1 rounded-card bg-card p-4">
              <Text className="mb-1 text-xs text-muted">Easiest Opponent</Text>
              {stats.easiest ? (
                <>
                  <Text className="text-base font-semibold text-white" numberOfLines={1}>
                    {stats.easiest.opponentName}
                  </Text>
                  <Text className="mt-0.5 text-xs text-primary">
                    {stats.easiest.winRate}% win rate
                  </Text>
                </>
              ) : (
                <Text className="text-xs text-muted">Play 3+ matches vs someone to see this</Text>
              )}
            </View>
            <View className="flex-1 rounded-card bg-card p-4">
              <Text className="mb-1 text-xs text-muted">Hardest Opponent</Text>
              {stats.hardest ? (
                <>
                  <Text className="text-base font-semibold text-white" numberOfLines={1}>
                    {stats.hardest.opponentName}
                  </Text>
                  <Text className="mt-0.5 text-xs text-danger">
                    {stats.hardest.winRate}% win rate
                  </Text>
                </>
              ) : (
                <Text className="text-xs text-muted">Play 3+ matches vs someone to see this</Text>
              )}
            </View>
          </View>

          <View className="mb-8 rounded-card bg-card p-4">
            <View className="flex-row justify-between">
              <Text className="text-sm text-muted">Average Match Length</Text>
              <Text className="text-sm font-medium text-white">
                {formatDuration(stats.averageMatchDurationSeconds)}
              </Text>
            </View>
          </View>
        </>
      )}

      <Text className="mb-3 text-sm font-semibold text-muted">Achievements</Text>
      {isLoadingAchievements || !achievements ? (
        <ActivityIndicator color={Colors.primary} className="my-6" />
      ) : (
        <View className="mb-8">
          <AchievementGrid achievements={achievements} />
        </View>
      )}
    </ScrollView>
  );
}
