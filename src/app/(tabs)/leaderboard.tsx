import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useRef } from 'react';
import { ActivityIndicator, FlatList, Text, View } from 'react-native';

import { LeaderboardRow } from '@/components/leaderboard/LeaderboardRow';
import { PressableScale } from '@/components/ui/PressableScale';
import { Colors } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useCommunity } from '@/hooks/useCommunity';
import { useLeaderboard } from '@/hooks/useLeaderboard';
import { useProfile } from '@/hooks/useProfile';
import type { LeaderboardEntry } from '@/lib/leaderboard';

export default function LeaderboardScreen() {
  const { user } = useAuth();
  const { data: profile } = useProfile();
  const { data: community } = useCommunity();
  const { data: entries, isLoading } = useLeaderboard();
  const listRef = useRef<FlatList<LeaderboardEntry>>(null);

  const myEntry = entries?.find((e) => e.id === user?.id);
  const myIndex = entries?.findIndex((e) => e.id === user?.id) ?? -1;
  const hasCommunity = !!profile?.community_id;

  const handleJumpToMe = () => {
    if (myIndex >= 0) {
      listRef.current?.scrollToIndex({ index: myIndex, animated: true, viewPosition: 0.5 });
    }
  };

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator color={Colors.primary} />
      </View>
    );
  }

  // No community — show prompt
  if (!hasCommunity) {
    return (
      <View className="flex-1 items-center justify-center bg-background px-8">
        <Text style={{ fontSize: 48 }} className="mb-4">
          🏆
        </Text>
        <Text className="mb-2 text-xl font-bold text-text">No Community Yet</Text>
        <Text className="mb-8 text-center text-sm" style={{ color: Colors.textSecondary }}>
          Join or create a community to see a leaderboard with your fellow players.
        </Text>
        <PressableScale
          scaleTo={0.97}
          onPress={() => router.push('/community/setup')}
          className="w-full items-center rounded-xl py-4"
          style={{ backgroundColor: Colors.primary }}
        >
          <Text className="text-base font-bold" style={{ color: '#062B1D' }}>
            Join a Community
          </Text>
        </PressableScale>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-background px-5 pt-16">
      <View className="mb-4 flex-row items-center justify-between">
        <View>
          <Text className="text-2xl font-bold text-text">Leaderboard</Text>
          {community ? (
            <Text className="text-xs" style={{ color: Colors.primary }}>
              {community.name}
            </Text>
          ) : null}
        </View>
        <PressableScale
          scaleTo={0.95}
          onPress={() => router.push('/community/detail')}
          className="flex-row items-center gap-1.5 rounded-full px-3 py-1.5"
          style={{
            backgroundColor: Colors.surface,
            borderWidth: 1,
            borderColor: Colors.borderSubtle,
          }}
        >
          <Ionicons name="people" size={14} color={Colors.textSecondary} />
          <Text className="text-xs font-medium" style={{ color: Colors.textSecondary }}>
            My Community
          </Text>
        </PressableScale>
      </View>

      <FlatList
        ref={listRef}
        data={entries ?? []}
        keyExtractor={(item) => item.id}
        contentContainerClassName="gap-2 pb-24"
        onScrollToIndexFailed={({ index }) => {
          listRef.current?.scrollToOffset({ offset: index * 72, animated: true });
        }}
        ListEmptyComponent={
          <View className="mt-12 items-center px-6">
            <Text className="mb-2 text-base font-semibold text-text">Just you so far!</Text>
            <Text className="text-center text-sm" style={{ color: Colors.textSecondary }}>
              Share your invite code with others to grow your community leaderboard.
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <LeaderboardRow entry={item} isCurrentUser={item.id === user?.id} useCommunityElo />
        )}
      />

      {myEntry ? (
        <PressableScale
          scaleTo={0.97}
          onPress={handleJumpToMe}
          className="absolute bottom-6 left-5 right-5 flex-row items-center justify-between rounded-xl bg-primary px-5 py-4"
        >
          <View className="flex-row items-center gap-2">
            <Ionicons name="locate" size={18} color="#062B1D" />
            <Text className="text-sm font-semibold" style={{ color: '#062B1D' }}>
              Your Rank: #{myEntry.rank}
            </Text>
          </View>
          <Text className="text-sm font-bold" style={{ color: '#062B1D' }}>
            {myEntry.community_elo} Elo
          </Text>
        </PressableScale>
      ) : null}
    </View>
  );
}
