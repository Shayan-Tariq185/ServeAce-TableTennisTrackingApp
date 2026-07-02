import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';

import { Button } from '@/components/ui/Button';
import { Confetti } from '@/components/match/Confetti';
import { Colors } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { fetchMatch, fetchMatchSets } from '@/lib/matches';
import { calculatePerformanceRating } from '@/lib/performanceRating';
import type { MatchSet, MatchWithProfiles } from '@/types/match';

function formatDuration(seconds: number | null) {
  if (!seconds) return '—';
  const minutes = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${minutes}m ${secs}s`;
}

export default function MatchSummaryScreen() {
  const { matchId } = useLocalSearchParams<{ matchId: string }>();
  const { user } = useAuth();
  const [match, setMatch] = useState<MatchWithProfiles | null>(null);
  const [sets, setSets] = useState<MatchSet[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!matchId) return;
    Promise.all([fetchMatch(matchId), fetchMatchSets(matchId)])
      .then(([loadedMatch, loadedSets]) => {
        setMatch(loadedMatch);
        setSets(loadedSets);
      })
      .finally(() => setIsLoading(false));
  }, [matchId]);

  if (isLoading || !match) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator color={Colors.primary} />
      </View>
    );
  }

  const winner = match.winner_id === match.player1_id ? match.player1 : match.player2;
  const loser = match.winner_id === match.player1_id ? match.player2 : match.player1;
  const player1SetsWon = sets.filter((s) => s.winner_id === match.player1_id).length;
  const player2SetsWon = sets.filter((s) => s.winner_id === match.player2_id).length;

  const currentUserWon = match.winner_id === user?.id;
  const currentUserIsPlayer = user?.id === match.player1_id || user?.id === match.player2_id;

  const performanceRatings = currentUserIsPlayer
    ? {
        you: calculatePerformanceRating(
          currentUserWon,
          sets,
          user!.id,
          user!.id === match.player1_id ? match.player2_id : match.player1_id
        ),
      }
    : null;

  return (
    <View className="flex-1 bg-background">
      {currentUserWon ? <Confetti /> : null}

      <ScrollView contentContainerClassName="px-6 pt-20 pb-12">
        <Animated.View entering={FadeInDown.duration(400)} className="items-center">
          <Ionicons name="trophy" size={56} color={Colors.accent} />
          <Text className="mb-1 mt-4 text-2xl font-bold text-white">{winner.full_name} Wins!</Text>
          <Text className="mb-1 text-base text-muted">
            beat {loser.full_name} · {Math.max(player1SetsWon, player2SetsWon)}-
            {Math.min(player1SetsWon, player2SetsWon)} sets
          </Text>
          <Text className="mb-6 text-sm text-muted">{formatDuration(match.duration_seconds)}</Text>
        </Animated.View>

        {performanceRatings ? (
          <Animated.View
            entering={FadeInUp.delay(100).duration(400)}
            className="mb-6 items-center rounded-card bg-surface p-6"
            style={{ borderWidth: 1, borderColor: Colors.borderSubtle }}
          >
            <Text className="text-xs font-medium tracking-wide text-text-secondary">
              Your Performance Rating
            </Text>
            <Text
              className="mt-1 text-4xl font-bold"
              style={{
                color:
                  performanceRatings.you >= 71
                    ? Colors.success
                    : performanceRatings.you >= 41
                      ? Colors.warning
                      : Colors.danger,
              }}
            >
              {performanceRatings.you}
            </Text>
            <Text className="mt-1 text-xs text-text-tertiary">out of 100</Text>
          </Animated.View>
        ) : null}

        <Animated.View
          entering={FadeInUp.delay(150).duration(400)}
          className="mb-6 rounded-card bg-surface p-5"
          style={{ borderWidth: 1, borderColor: Colors.borderSubtle }}
        >
          <Text className="mb-3 text-xs font-medium tracking-wide text-text-secondary">
            Set Scores
          </Text>
          <View className="flex-row justify-between">
            {sets.map((set) => (
              <View key={set.id} className="items-center">
                <Text className="text-xs text-text-tertiary">Set {set.set_number}</Text>
                <Text className="mt-1 text-base font-semibold text-text">
                  {set.player1_score}-{set.player2_score}
                </Text>
              </View>
            ))}
          </View>
        </Animated.View>

        <Button label="Back to Home" onPress={() => router.replace('/(tabs)/home')} />
      </ScrollView>
    </View>
  );
}
