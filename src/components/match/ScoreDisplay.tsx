import { useEffect } from 'react';
import { Text, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
} from 'react-native-reanimated';

import { PressableScale } from '@/components/ui/PressableScale';
import { Colors } from '@/constants/theme';
import type { Profile } from '@/types/profile';

type ScoreDisplayProps = {
  player1: Profile;
  player2: Profile;
  player1Score: number;
  player2Score: number;
  server: 1 | 2;
  onScorePlayer1: () => void;
  onScorePlayer2: () => void;
  disabled?: boolean;
};

function PlayerScoreColumn({
  name,
  score,
  isServing,
  onPress,
  disabled,
}: {
  name: string;
  score: number;
  isServing: boolean;
  onPress: () => void;
  disabled?: boolean;
}) {
  const scoreScale = useSharedValue(1);

  // Score-pop animation: when the score number changes, do a quick pop
  // (scale up then back to 1) so the point registers as an event, not
  // just a digit change. Per the doc: "this alone makes the scorekeeper
  // feel dramatically more alive."
  useEffect(() => {
    scoreScale.value = withSequence(
      withSpring(1.18, { damping: 10, stiffness: 300 }),
      withSpring(1, { damping: 14, stiffness: 220 })
    );
  }, [score, scoreScale]);

  const scoreAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scoreScale.value }],
  }));

  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled}
      scaleTo={0.96}
      className={`flex-1 items-center justify-center rounded-lg py-10 ${
        isServing ? 'bg-raised' : 'bg-surface'
      } ${disabled ? 'opacity-60' : ''}`}
      style={
        isServing
          ? {
              borderWidth: 1.5,
              borderColor: Colors.primary,
              shadowColor: Colors.primary,
              shadowOpacity: 0.22,
              shadowRadius: 18,
              shadowOffset: { width: 0, height: 0 },
              elevation: 6,
            }
          : {
              borderWidth: 1,
              borderColor: Colors.borderSubtle,
            }
      }
    >
      <View className="mb-3 flex-row items-center gap-2">
        {isServing ? <View className="h-2 w-2 rounded-full bg-primary" /> : null}
        <Text
          className={`text-base font-semibold ${isServing ? 'text-text' : 'text-text-secondary'}`}
          numberOfLines={1}
        >
          {name}
        </Text>
      </View>
      <Animated.Text
        style={[scoreAnimStyle, { fontSize: 72, fontWeight: '700', color: Colors.text }]}
      >
        {score}
      </Animated.Text>
    </PressableScale>
  );
}

export function ScoreDisplay({
  player1,
  player2,
  player1Score,
  player2Score,
  server,
  onScorePlayer1,
  onScorePlayer2,
  disabled = false,
}: ScoreDisplayProps) {
  return (
    <View className="flex-row gap-3">
      <PlayerScoreColumn
        name={player1.full_name.split(' ')[0]}
        score={player1Score}
        isServing={server === 1}
        onPress={onScorePlayer1}
        disabled={disabled}
      />
      <PlayerScoreColumn
        name={player2.full_name.split(' ')[0]}
        score={player2Score}
        isServing={server === 2}
        onPress={onScorePlayer2}
        disabled={disabled}
      />
    </View>
  );
}
