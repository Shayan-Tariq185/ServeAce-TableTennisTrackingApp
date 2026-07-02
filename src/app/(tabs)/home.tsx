import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { NotificationBell } from '@/components/social/NotificationBell';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { PressableScale } from '@/components/ui/PressableScale';
import { Colors } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useLeaderboard } from '@/hooks/useLeaderboard';
import { useMatchHistory } from '@/hooks/useMatchHistory';
import { useProfile } from '@/hooks/useProfile';
import { logout } from '@/lib/auth';

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'GOOD MORNING';
  if (hour < 17) return 'GOOD AFTERNOON';
  return 'GOOD EVENING';
}

export default function HomeScreen() {
  const { user } = useAuth();
  const { data: profile, isLoading } = useProfile();
  const { data: leaderboard } = useLeaderboard();
  const { data: matchHistory } = useMatchHistory();

  const myEntry = leaderboard?.find((e) => e.id === user?.id);
  const myRank = myEntry?.rank;

  // How many Elo points to the next rank up
  const nextRankEntry =
    myRank && myRank > 1 ? leaderboard?.find((e) => e.rank === myRank - 1) : null;
  const eloToNextRank = nextRankEntry
    ? nextRankEntry.elo_rating - (profile?.elo_rating ?? 0)
    : null;

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator color={Colors.primary} />
      </View>
    );
  }

  if (!profile) {
    return (
      <View className="flex-1 items-center justify-center bg-background px-6">
        <Text className="mb-2 text-center text-lg font-semibold text-danger">No profile found</Text>
        <Text className="mb-6 text-center text-sm text-muted">
          Your account exists, but no profile data could be loaded. Try logging out and back in.
        </Text>
        <Button label="Log Out" variant="secondary" onPress={() => logout()} />
      </View>
    );
  }

  const hasPlayedMatches = profile.matches_played > 0;
  const winRate = hasPlayedMatches ? Math.round((profile.wins / profile.matches_played) * 100) : 0;

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerClassName="pb-12"
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <Animated.View
        entering={FadeInDown.duration(350)}
        className="flex-row items-center justify-between px-5 pt-14 pb-4"
      >
        <View className="flex-row items-center gap-3">
          <Avatar fullName={profile.full_name} avatarUrl={profile.avatar_url} size={42} />
          <View>
            <Text
              className="text-xs font-semibold tracking-widest"
              style={{ color: Colors.textTertiary }}
            >
              {getGreeting()}
            </Text>
            <Text className="text-lg font-bold text-text">{profile.full_name}</Text>
          </View>
        </View>
        <NotificationBell />
      </Animated.View>

      <View className="px-5">
        {/* Hero Elo card */}
        <Animated.View
          entering={FadeInDown.delay(60).duration(400).springify().damping(18)}
          className="mb-3 overflow-hidden rounded-xl"
          style={{ borderWidth: 1, borderColor: Colors.borderSubtle }}
        >
          {/* Gradient background */}
          <View className="absolute inset-0">
            <Svg width="100%" height="100%">
              <Defs>
                <LinearGradient id="eloGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <Stop offset="0%" stopColor="#1A2E40" />
                  <Stop offset="100%" stopColor="#0F1A24" />
                </LinearGradient>
              </Defs>
              <Rect x="0" y="0" width="100%" height="100%" fill="url(#eloGrad)" />
            </Svg>
          </View>

          <View className="p-5">
            <View className="mb-2 flex-row items-center justify-between">
              <Text
                className="text-xs font-bold tracking-widest"
                style={{ color: Colors.textSecondary }}
              >
                ELO RATING
              </Text>
              {myRank ? (
                <PressableScale
                  scaleTo={0.95}
                  onPress={() => router.push('/(tabs)/leaderboard')}
                  className="flex-row items-center gap-1.5 rounded-full px-3 py-1"
                  style={{ backgroundColor: `${Colors.warning}20` }}
                >
                  <Text style={{ fontSize: 12 }}>🏆</Text>
                  <Text className="text-xs font-bold" style={{ color: Colors.warning }}>
                    Rank #{myRank}
                  </Text>
                </PressableScale>
              ) : null}
            </View>

            <Text
              className="mb-3 font-bold"
              style={{ fontSize: 52, color: Colors.text, lineHeight: 58 }}
            >
              {profile.elo_rating}
            </Text>

            {/* Progress bar + hint */}
            {eloToNextRank && eloToNextRank > 0 ? (
              <View>
                <View
                  className="mb-1.5 h-1 overflow-hidden rounded-full"
                  style={{ backgroundColor: Colors.borderStrong }}
                >
                  <View
                    className="h-full rounded-full"
                    style={{
                      backgroundColor: Colors.primary,
                      width: `${Math.min(100, Math.max(5, 100 - (eloToNextRank / 50) * 100))}%`,
                    }}
                  />
                </View>
                <Text className="text-xs" style={{ color: Colors.textTertiary }}>
                  {eloToNextRank} Elo to rank #{myRank! - 1}
                </Text>
              </View>
            ) : myRank === 1 ? (
              <Text className="mt-4 text-xs" style={{ color: Colors.primary }}>
                🏆 You&apos;re #1 on the leaderboard
              </Text>
            ) : null}
          </View>
        </Animated.View>

        {/* Win Rate + Streak */}
        <View className="mb-3 flex-row gap-3">
          <Animated.View
            entering={FadeInDown.delay(120).duration(400).springify().damping(18)}
            className="flex-1 rounded-xl p-4"
            style={{
              backgroundColor: Colors.surface,
              borderWidth: 1,
              borderColor: Colors.borderSubtle,
            }}
          >
            <View className="mb-2 flex-row items-center gap-1.5">
              <Ionicons name="bar-chart" size={14} color={Colors.secondary} />
              <Text
                className="text-xs font-semibold tracking-wide"
                style={{ color: Colors.textSecondary }}
              >
                WIN RATE
              </Text>
            </View>
            <Text className="text-2xl font-bold" style={{ color: Colors.secondary }}>
              {winRate}
              <Text className="text-sm" style={{ color: Colors.textSecondary }}>
                %
              </Text>
            </Text>
            {/* Mini bar */}
            <View
              className="mt-2 h-0.5 overflow-hidden rounded-full"
              style={{ backgroundColor: Colors.borderStrong }}
            >
              <View
                className="h-full rounded-full"
                style={{ backgroundColor: Colors.secondary, width: `${winRate}%` }}
              />
            </View>
          </Animated.View>

          <Animated.View
            entering={FadeInDown.delay(160).duration(400).springify().damping(18)}
            className="flex-1 rounded-xl p-4"
            style={{
              backgroundColor: Colors.surface,
              borderWidth: 1,
              borderColor: Colors.borderSubtle,
            }}
          >
            <View className="mb-2 flex-row items-center gap-1.5">
              <Ionicons name="flame" size={14} color={Colors.warning} />
              <Text
                className="text-xs font-semibold tracking-wide"
                style={{ color: Colors.textSecondary }}
              >
                CURRENT STREAK
              </Text>
            </View>
            <Text className="text-2xl font-bold" style={{ color: Colors.warning }}>
              {Math.abs(profile.current_streak)}
              <Text className="text-sm font-semibold" style={{ color: Colors.warning }}>
                {profile.current_streak >= 0 ? 'W' : 'L'}
              </Text>
            </Text>
          </Animated.View>
        </View>

        {/* YOUR RECORD */}
        <Animated.View
          entering={FadeInDown.delay(200).duration(400).springify().damping(18)}
          className="mb-4 rounded-xl p-4"
          style={{
            backgroundColor: Colors.surface,
            borderWidth: 1,
            borderColor: Colors.borderSubtle,
          }}
        >
          <Text
            className="mb-3 text-xs font-bold tracking-widest"
            style={{ color: Colors.textSecondary }}
          >
            YOUR RECORD
          </Text>
          <View className="flex-row justify-around">
            <View className="items-center">
              <Text className="text-2xl font-bold" style={{ color: Colors.success }}>
                {profile.wins}
              </Text>
              <Text className="text-xs" style={{ color: Colors.textTertiary }}>
                Wins
              </Text>
            </View>
            <View className="w-px" style={{ backgroundColor: Colors.borderSubtle }} />
            <View className="items-center">
              <Text className="text-2xl font-bold" style={{ color: Colors.danger }}>
                {profile.losses}
              </Text>
              <Text className="text-xs" style={{ color: Colors.textTertiary }}>
                Losses
              </Text>
            </View>
            <View className="w-px" style={{ backgroundColor: Colors.borderSubtle }} />
            <View className="items-center">
              <Text className="text-2xl font-bold text-text">{profile.longest_win_streak}</Text>
              <Text className="text-xs" style={{ color: Colors.textTertiary }}>
                Best Streak
              </Text>
            </View>
          </View>
        </Animated.View>

        {/* JUMP BACK IN */}
        <Animated.View
          entering={FadeInUp.delay(240).duration(400).springify().damping(18)}
          className="mb-6"
        >
          <Text
            className="mb-2 text-xs font-bold tracking-widest"
            style={{ color: Colors.textSecondary }}
          >
            JUMP BACK IN
          </Text>
          <PressableScale
            scaleTo={0.97}
            onPress={() => router.push('/(tabs)/play')}
            className="flex-row items-center justify-between rounded-xl px-5 py-4"
            style={{ backgroundColor: Colors.primary }}
          >
            <View className="flex-row items-center gap-3">
              <Text style={{ fontSize: 22 }}>🏓</Text>
              <View>
                <Text className="text-base font-bold" style={{ color: '#062B1D' }}>
                  Start a quick match
                </Text>
                <Text className="text-xs" style={{ color: 'rgba(6,43,29,0.65)' }}>
                  Pick an opponent &amp; score live
                </Text>
              </View>
            </View>
            <Ionicons name="arrow-forward" size={20} color="#062B1D" />
          </PressableScale>
        </Animated.View>

        {/* RECENT MATCHES */}
        <Animated.View entering={FadeInDown.delay(280).duration(400)}>
          <View className="mb-3 flex-row items-center justify-between">
            <Text
              className="text-xs font-bold tracking-widest"
              style={{ color: Colors.textSecondary }}
            >
              RECENT MATCHES
            </Text>
            <PressableScale scaleTo={0.95} onPress={() => router.push('/match-history')}>
              <Text className="text-xs font-semibold" style={{ color: Colors.primary }}>
                See All
              </Text>
            </PressableScale>
          </View>

          {!matchHistory || matchHistory.length === 0 ? (
            <View
              className="rounded-xl p-5"
              style={{
                backgroundColor: Colors.surface,
                borderWidth: 1,
                borderColor: Colors.borderSubtle,
              }}
            >
              <Text className="text-sm" style={{ color: Colors.textTertiary }}>
                No matches yet — head to the Play tab to get started.
              </Text>
            </View>
          ) : (
            <View className="gap-2">
              {matchHistory.slice(0, 3).map(({ match, setsWon }) => {
                const isPlayer1 = match.player1_id === user?.id;
                const opponent = isPlayer1 ? match.player2 : match.player1;
                const mySetsWon = isPlayer1 ? setsWon.p1SetsWon : setsWon.p2SetsWon;
                const theirSetsWon = isPlayer1 ? setsWon.p2SetsWon : setsWon.p1SetsWon;
                const won = match.winner_id === user?.id;

                return (
                  <PressableScale
                    key={match.id}
                    scaleTo={0.98}
                    onPress={() => router.push(`/match/${match.id}/summary`)}
                    className="flex-row items-center rounded-xl p-4"
                    style={{
                      backgroundColor: Colors.surface,
                      borderLeftWidth: 2.5,
                      borderLeftColor: won ? Colors.success : Colors.danger,
                      borderTopWidth: 1,
                      borderRightWidth: 1,
                      borderBottomWidth: 1,
                      borderTopColor: Colors.borderSubtle,
                      borderRightColor: Colors.borderSubtle,
                      borderBottomColor: Colors.borderSubtle,
                    }}
                  >
                    <Avatar
                      fullName={opponent.full_name}
                      avatarUrl={opponent.avatar_url}
                      size={38}
                    />
                    <Text className="ml-3 flex-1 text-sm font-medium text-text" numberOfLines={1}>
                      vs {opponent.full_name}
                    </Text>
                    <View
                      className="rounded-full px-3 py-1"
                      style={{
                        backgroundColor: won ? Colors.successBg : Colors.dangerBg,
                      }}
                    >
                      <Text
                        className="text-xs font-semibold"
                        style={{ color: won ? Colors.success : Colors.danger }}
                      >
                        {won ? 'Won' : 'Lost'} {mySetsWon}-{theirSetsWon}
                      </Text>
                    </View>
                  </PressableScale>
                );
              })}
            </View>
          )}
        </Animated.View>
      </View>
    </ScrollView>
  );
}
