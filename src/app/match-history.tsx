import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { ActivityIndicator, FlatList, Text, View } from 'react-native';

import { Avatar } from '@/components/ui/Avatar';
import { PressableScale } from '@/components/ui/PressableScale';
import { Colors } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useMatchHistory } from '@/hooks/useMatchHistory';
import { MATCH_FORMAT_LABELS } from '@/types/match';

function formatDate(isoDate: string) {
  const date = new Date(isoDate);
  const today = new Date();
  const isToday = date.toDateString() === today.toDateString();
  if (isToday) {
    return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  }
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export default function MatchHistoryScreen() {
  const { user } = useAuth();
  const { data: history, isLoading } = useMatchHistory();

  return (
    <View className="flex-1 bg-background px-6 pt-16">
      <View className="mb-5 flex-row items-center gap-3">
        <PressableScale scaleTo={0.9} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={24} color={Colors.text} />
        </PressableScale>
        <Text className="text-2xl font-bold text-text">Match History</Text>
      </View>

      {isLoading ? (
        <ActivityIndicator color={Colors.primary} className="mt-6" />
      ) : (
        <FlatList
          data={history ?? []}
          keyExtractor={(item) => item.match.id}
          contentContainerClassName="gap-3 pb-10"
          ListEmptyComponent={
            <Text className="mt-6 text-center text-sm text-muted">
              No matches yet — your completed games will show up here.
            </Text>
          }
          renderItem={({ item }) => {
            const { match, setsWon } = item;
            const isPlayer1 = match.player1_id === user?.id;
            const opponent = isPlayer1 ? match.player2 : match.player1;
            const mySetsWon = isPlayer1 ? setsWon.p1SetsWon : setsWon.p2SetsWon;
            const theirSetsWon = isPlayer1 ? setsWon.p2SetsWon : setsWon.p1SetsWon;
            const won = match.winner_id === user?.id;

            return (
              <PressableScale
                scaleTo={0.98}
                onPress={() => router.push(`/match/${match.id}/summary`)}
                className="flex-row items-center rounded-card bg-surface p-4"
                style={{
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
                <Avatar fullName={opponent.full_name} avatarUrl={opponent.avatar_url} size={44} />

                <View className="ml-3 flex-1">
                  <View className="flex-row items-center gap-2">
                    <Text className="text-base font-semibold text-text" numberOfLines={1}>
                      vs {opponent.full_name}
                    </Text>
                    {match.is_private ? (
                      <Ionicons name="lock-closed" size={12} color={Colors.violet} />
                    ) : null}
                  </View>
                  <Text className="text-xs text-text-tertiary">
                    {MATCH_FORMAT_LABELS[match.format]} ·{' '}
                    {formatDate(match.ended_at ?? match.started_at)}
                  </Text>
                </View>

                <View
                  className="rounded-full px-3 py-1"
                  style={{ backgroundColor: won ? Colors.successBg : Colors.dangerBg }}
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
          }}
        />
      )}
    </View>
  );
}
