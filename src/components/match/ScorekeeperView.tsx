import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useReducer, useRef, useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ScoreDisplay } from '@/components/match/ScoreDisplay';
import { ServePickerOverlay } from '@/components/match/ServePickerOverlay';
import { SetTracker } from '@/components/match/SetTracker';
import { Colors } from '@/constants/theme';
import { abandonMatch, completeMatch, createSet, recordPoint, updateSetScore } from '@/lib/matches';
import { createInitialState, scorekeeperReducer } from '@/lib/scorekeeperReducer';
import { MATCH_FORMAT_LABELS } from '@/types/match';
import type { MatchWithProfiles } from '@/types/match';

type ScorekeeperViewProps = {
  matchId: string;
  match: MatchWithProfiles;
  initialSetId: string;
};

export function ScorekeeperView({ matchId, match, initialSetId }: ScorekeeperViewProps) {
  const insets = useSafeAreaInsets();

  const [state, dispatch] = useReducer(scorekeeperReducer, createInitialState(match.format, 1));
  const [isFinishing, setIsFinishing] = useState(false);
  // null = serve picker not yet dismissed (shown on mount)
  // 1 or 2 = server decided, game can begin
  const [initialServer, setInitialServer] = useState<1 | 2 | null>(null);

  const currentSetIdRef = useRef<string>(initialSetId);
  const pointCounterRef = useRef(0);
  const matchStartRef = useRef<number>(new Date(match.started_at).getTime());

  const handleServeDecided = (server: 1 | 2) => {
    // Reinitialise the reducer state with the actual chosen server,
    // then allow scoring to begin.
    dispatch({ type: 'SET_INITIAL_SERVER', server });
    setInitialServer(server);
  };

  const handleScore = (player: 1 | 2) => {
    const newP1 = player === 1 ? state.player1Score + 1 : state.player1Score;
    const newP2 = player === 2 ? state.player2Score + 1 : state.player2Score;

    dispatch({ type: 'SCORE_POINT', scoredBy: player, pointType: null });
    pointCounterRef.current += 1;

    const setId = currentSetIdRef.current;
    const scorerId = player === 1 ? match.player1_id : match.player2_id;
    // Fire-and-forget: scoring must stay instant. The reducer's local state
    // is the source of truth for the live UI; these writes sync it to the
    // DB in the background. Each write sends the full current score (not a
    // delta), so a missed write self-heals on the very next point.
    recordPoint(setId, scorerId, pointCounterRef.current).catch(() => {});
    updateSetScore(setId, newP1, newP2).catch(() => {});
  };

  const handleUndo = () => {
    if (state.pointHistory.length === 0) return;
    const lastPoint = state.pointHistory[state.pointHistory.length - 1];
    const newP1 = lastPoint.scoredBy === 1 ? state.player1Score - 1 : state.player1Score;
    const newP2 = lastPoint.scoredBy === 2 ? state.player2Score - 1 : state.player2Score;

    dispatch({ type: 'UNDO_LAST_POINT' });
    updateSetScore(currentSetIdRef.current, newP1, newP2).catch(() => {});
  };

  const handleStartNextSet = async () => {
    const setWinnerId =
      state.player1Score > state.player2Score ? match.player1_id : match.player2_id;
    await updateSetScore(
      currentSetIdRef.current,
      state.player1Score,
      state.player2Score,
      setWinnerId
    ).catch(() => {});

    const nextSetNumber = state.currentSetNumber + 1;
    dispatch({ type: 'START_NEXT_SET' });
    pointCounterRef.current = 0;

    const newSetId = await createSet(matchId, nextSetNumber).catch(() => null);
    if (newSetId) currentSetIdRef.current = newSetId;
  };

  const handleFinishMatch = async (winner: 1 | 2) => {
    setIsFinishing(true);
    const winnerId = winner === 1 ? match.player1_id : match.player2_id;
    const player1SetsWon = state.completedSets.filter((s) => s.winner === 1).length;
    const player2SetsWon = state.completedSets.filter((s) => s.winner === 2).length;
    const durationSeconds = Math.round((Date.now() - matchStartRef.current) / 1000);

    try {
      // For Bo1 (and the deciding set of any format where the match ended
      // without going through handleStartNextSet), the current set's winner_id
      // was never written to the DB — handleStartNextSet is what normally does
      // that, but for the final/only set we skip straight to here. Write it now
      // so fetchSetsWonByMatch can correctly count it as 1-0 or 0-1 rather
      // than seeing winner_id=null and producing the wrong 0-0 display.
      await updateSetScore(
        currentSetIdRef.current,
        state.player1Score,
        state.player2Score,
        winnerId
      ).catch(() => {});

      await completeMatch(matchId, winnerId, player1SetsWon, player2SetsWon, durationSeconds);
      router.replace(`/match/${matchId}/summary`);
    } catch {
      Alert.alert('Could not finish match', 'Please check your connection and try again.');
      setIsFinishing(false);
    }
  };

  const handleAbandon = () => {
    Alert.alert('End match early?', 'This match will be marked as abandoned, not completed.', [
      { text: 'Keep Playing', style: 'cancel' },
      {
        text: 'End Match',
        style: 'destructive',
        onPress: async () => {
          await abandonMatch(matchId).catch(() => {});
          router.back();
        },
      },
    ]);
  };

  const player1SetsWon = state.completedSets.filter((s) => s.winner === 1).length;
  const player2SetsWon = state.completedSets.filter((s) => s.winner === 2).length;

  return (
    <View
      className="flex-1 bg-background px-5"
      style={{ paddingTop: insets.top + 12, paddingBottom: insets.bottom + 16 }}
    >
      {/* Header */}
      <View className="mb-4 flex-row items-center justify-between">
        <Pressable onPress={handleAbandon} className="p-2">
          <Ionicons name="close" size={24} color={Colors.muted} />
        </Pressable>
        <View className="items-center">
          <Text className="text-sm font-semibold text-white">
            Set {state.currentSetNumber} · {MATCH_FORMAT_LABELS[match.format]}
          </Text>
          <Text className="text-xs text-muted">
            {player1SetsWon} – {player2SetsWon} sets
          </Text>
        </View>
        <Pressable onPress={handleUndo} disabled={state.pointHistory.length === 0} className="p-2">
          <Ionicons
            name="arrow-undo"
            size={22}
            color={state.pointHistory.length === 0 ? Colors.muted : Colors.text}
          />
        </Pressable>
      </View>

      <SetTracker sets={state.completedSets} />

      <View className="flex-1 justify-center">
        <ScoreDisplay
          player1={match.player1}
          player2={match.player2}
          player1Score={state.player1Score}
          player2Score={state.player2Score}
          server={state.server}
          disabled={state.isSetComplete || state.matchWinner !== null}
          onScorePlayer1={() => handleScore(1)}
          onScorePlayer2={() => handleScore(2)}
        />
      </View>

      {/* Set / match complete actions */}
      {state.matchWinner ? (
        <Pressable
          onPress={() => handleFinishMatch(state.matchWinner!)}
          disabled={isFinishing}
          className="items-center rounded-2xl bg-primary py-4"
        >
          {isFinishing ? (
            <Text className="text-base font-semibold text-black">Finishing…</Text>
          ) : (
            <>
              <Text className="text-base font-semibold text-black" numberOfLines={1}>
                {state.matchWinner === 1
                  ? match.player1.full_name.split(' ')[0]
                  : match.player2.full_name.split(' ')[0]}{' '}
                Wins! 🏆
              </Text>
              <Text className="mt-0.5 text-xs font-medium text-black/70">Tap to view summary</Text>
            </>
          )}
        </Pressable>
      ) : state.isSetComplete ? (
        <Pressable
          onPress={handleStartNextSet}
          className="items-center rounded-2xl bg-secondary py-4"
        >
          <Text className="text-base font-semibold text-white">
            Start Set {state.currentSetNumber + 1}
          </Text>
        </Pressable>
      ) : null}

      {/* Serve picker — shown before the first point of the match only */}
      {initialServer === null ? (
        <ServePickerOverlay
          player1Name={match.player1.full_name.split(' ')[0]}
          player2Name={match.player2.full_name.split(' ')[0]}
          onServeDecided={handleServeDecided}
        />
      ) : null}
    </View>
  );
}
