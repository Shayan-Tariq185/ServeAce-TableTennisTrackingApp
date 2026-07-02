import { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { PressableScale } from '@/components/ui/PressableScale';
import { Colors } from '@/constants/theme';

type ServePickerOverlayProps = {
  player1Name: string;
  player2Name: string;
  onServeDecided: (server: 1 | 2) => void;
};

/**
 * Shown once at the start of a match, before any points are scored.
 * A single "Randomise" button picks who serves first. This is Set 1 only —
 * the scorekeeper's existing serve-alternation logic handles everything
 * after that point.
 */
export function ServePickerOverlay({
  player1Name,
  player2Name,
  onServeDecided,
}: ServePickerOverlayProps) {
  const [chosenServer, setChosenServer] = useState<1 | 2 | null>(null);
  const [isAnimating, setIsAnimating] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [flashedPlayer, setFlashedPlayer] = useState<1 | 2 | null>(null);

  const handleRandomise = () => {
    if (isAnimating) return;
    setIsAnimating(true);
    setChosenServer(null);

    // Flash between the two players rapidly, then settle on a random one
    let flashes = 0;
    const totalFlashes = 10 + Math.floor(Math.random() * 6); // 10-15 flashes
    let current: 1 | 2 = Math.random() < 0.5 ? 1 : 2;

    intervalRef.current = setInterval(() => {
      current = current === 1 ? 2 : 1;
      setFlashedPlayer(current);
      flashes++;

      if (flashes >= totalFlashes) {
        clearInterval(intervalRef.current!);
        const winner: 1 | 2 = Math.random() < 0.5 ? 1 : 2;
        setFlashedPlayer(winner);
        setChosenServer(winner);
        setIsAnimating(false);
      }
    }, 120);
  };

  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  const p1Style = useAnimatedStyle(() => ({
    transform: [{ scale: flashedPlayer === 1 ? 1.03 : 1 }],
  }));
  const p2Style = useAnimatedStyle(() => ({
    transform: [{ scale: flashedPlayer === 2 ? 1.03 : 1 }],
  }));

  return (
    <View
      className="absolute inset-0 items-center justify-center px-6"
      style={{ backgroundColor: 'rgba(10,10,11,0.96)' }}
    >
      <Text
        className="mb-2 text-xs font-bold tracking-widest"
        style={{ color: Colors.textTertiary }}
      >
        WHO SERVES FIRST?
      </Text>
      <Text className="mb-8 text-base" style={{ color: Colors.textSecondary }}>
        Tap Randomise to decide
      </Text>

      <View className="mb-8 w-full flex-row gap-4">
        {/* Player 1 */}
        <Animated.View style={[{ flex: 1 }, p1Style]}>
          <View
            className="items-center rounded-xl py-6"
            style={{
              backgroundColor: flashedPlayer === 1 ? Colors.primaryDim : Colors.surface,
              borderWidth: 1.5,
              borderColor:
                chosenServer === 1
                  ? Colors.primary
                  : flashedPlayer === 1
                    ? `${Colors.primary}60`
                    : Colors.borderSubtle,
            }}
          >
            {chosenServer === 1 ? (
              <Text className="mb-2" style={{ fontSize: 24 }}>
                🏓
              </Text>
            ) : (
              <View className="mb-2 h-8 w-8 items-center justify-center rounded-full bg-surface">
                <Text className="text-sm font-bold" style={{ color: Colors.textSecondary }}>
                  {player1Name[0]}
                </Text>
              </View>
            )}
            <Text
              className="text-sm font-semibold"
              style={{
                color: chosenServer === 1 ? Colors.primary : Colors.text,
              }}
              numberOfLines={1}
            >
              {player1Name}
            </Text>
            {chosenServer === 1 ? (
              <Text className="mt-1 text-xs" style={{ color: Colors.primary }}>
                Serves first
              </Text>
            ) : null}
          </View>
        </Animated.View>

        {/* Player 2 */}
        <Animated.View style={[{ flex: 1 }, p2Style]}>
          <View
            className="items-center rounded-xl py-6"
            style={{
              backgroundColor: flashedPlayer === 2 ? Colors.primaryDim : Colors.surface,
              borderWidth: 1.5,
              borderColor:
                chosenServer === 2
                  ? Colors.primary
                  : flashedPlayer === 2
                    ? `${Colors.primary}60`
                    : Colors.borderSubtle,
            }}
          >
            {chosenServer === 2 ? (
              <Text className="mb-2" style={{ fontSize: 24 }}>
                🏓
              </Text>
            ) : (
              <View className="mb-2 h-8 w-8 items-center justify-center rounded-full bg-surface">
                <Text className="text-sm font-bold" style={{ color: Colors.textSecondary }}>
                  {player2Name[0]}
                </Text>
              </View>
            )}
            <Text
              className="text-sm font-semibold"
              style={{
                color: chosenServer === 2 ? Colors.primary : Colors.text,
              }}
              numberOfLines={1}
            >
              {player2Name}
            </Text>
            {chosenServer === 2 ? (
              <Text className="mt-1 text-xs" style={{ color: Colors.primary }}>
                Serves first
              </Text>
            ) : null}
          </View>
        </Animated.View>
      </View>

      {chosenServer === null ? (
        <PressableScale
          scaleTo={0.96}
          onPress={handleRandomise}
          className="w-full items-center rounded-xl py-4"
          style={{ backgroundColor: isAnimating ? Colors.surface : Colors.primary }}
        >
          <Text
            className="text-base font-bold"
            style={{ color: isAnimating ? Colors.textSecondary : '#062B1D' }}
          >
            {isAnimating ? 'Picking...' : '🎲 Randomise'}
          </Text>
        </PressableScale>
      ) : (
        <PressableScale
          scaleTo={0.96}
          onPress={() => onServeDecided(chosenServer)}
          className="w-full items-center rounded-xl py-4"
          style={{ backgroundColor: Colors.primary }}
        >
          <Text className="text-base font-bold" style={{ color: '#062B1D' }}>
            Let&apos;s Play →
          </Text>
        </PressableScale>
      )}
    </View>
  );
}
