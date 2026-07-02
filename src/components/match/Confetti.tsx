import { useEffect, useMemo } from 'react';
import { Dimensions, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { Colors } from '@/constants/theme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const PIECE_COUNT = 28;
const COLORS = [Colors.primary, Colors.secondary, Colors.accent, '#FFFFFF'];

function ConfettiPiece({ index }: { index: number }) {
  const startX = useMemo(() => Math.random() * SCREEN_WIDTH, []);
  const color = useMemo(() => COLORS[index % COLORS.length], [index]);
  const rotationDirection = useMemo(() => (Math.random() > 0.5 ? 1 : -1), []);
  const delay = useMemo(() => Math.random() * 300, []);
  const fallDuration = useMemo(() => 1800 + Math.random() * 1200, []);
  const drift = useMemo(() => (Math.random() - 0.5) * 120, []);

  const translateY = useSharedValue(-40);
  const translateX = useSharedValue(0);
  const rotate = useSharedValue(0);
  const opacity = useSharedValue(1);

  useEffect(() => {
    translateY.value = withDelay(
      delay,
      withTiming(820, { duration: fallDuration, easing: Easing.in(Easing.quad) })
    );
    translateX.value = withDelay(delay, withTiming(drift, { duration: fallDuration }));
    rotate.value = withDelay(
      delay,
      withTiming(rotationDirection * 360 * 3, { duration: fallDuration })
    );
    opacity.value = withDelay(
      delay + fallDuration * 0.7,
      withTiming(0, { duration: fallDuration * 0.3 })
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: translateY.value },
      { translateX: translateX.value },
      { rotate: `${rotate.value}deg` },
    ],
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          left: startX,
          top: 0,
          width: 8,
          height: 12,
          backgroundColor: color,
          borderRadius: 2,
        },
        animatedStyle,
      ]}
    />
  );
}

/** Fire-once celebratory confetti burst, used on the post-match summary for the winner. */
export function Confetti() {
  return (
    <View pointerEvents="none" className="absolute inset-0 overflow-hidden">
      {Array.from({ length: PIECE_COUNT }).map((_, i) => (
        <ConfettiPiece key={i} index={i} />
      ))}
    </View>
  );
}
