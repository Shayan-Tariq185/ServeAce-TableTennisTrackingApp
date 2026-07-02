import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, View } from 'react-native';

import { ScorekeeperView } from '@/components/match/ScorekeeperView';
import { Colors } from '@/constants/theme';
import { createSet, fetchMatch } from '@/lib/matches';
import type { MatchWithProfiles } from '@/types/match';

export default function ScoreboardScreen() {
  const { matchId } = useLocalSearchParams<{ matchId: string }>();

  const [match, setMatch] = useState<MatchWithProfiles | null>(null);
  const [initialSetId, setInitialSetId] = useState<string | null>(null);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    if (!matchId) return;

    let isCancelled = false;

    (async () => {
      try {
        const loadedMatch = await fetchMatch(matchId);
        const setId = await createSet(matchId, 1);
        if (!isCancelled) {
          setMatch(loadedMatch);
          setInitialSetId(setId);
        }
      } catch {
        if (!isCancelled) setHasError(true);
      }
    })();

    return () => {
      isCancelled = true;
    };
  }, [matchId]);

  useEffect(() => {
    if (hasError) {
      Alert.alert('Couldn\u2019t load match', 'Please try again.', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    }
  }, [hasError]);

  if (!match || !initialSetId) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator color={Colors.primary} />
      </View>
    );
  }

  return <ScorekeeperView matchId={matchId} match={match} initialSetId={initialSetId} />;
}
