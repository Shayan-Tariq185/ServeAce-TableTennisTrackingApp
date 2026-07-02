import { useEffect, useState } from 'react';
import { Text, type TextProps } from 'react-native';
import {
  Easing,
  runOnJS,
  useAnimatedReaction,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

type AnimatedNumberProps = TextProps & {
  value: number;
  /** Text shown after the number, e.g. "%" for a win-rate stat. */
  suffix?: string;
  duration?: number;
};

/**
 * Counts up from 0 to `value` whenever `value` changes. Used for dashboard
 * stat cards (Elo, win rate, streak, etc.) per the Phase 1 "animated graphs"
 * requirement — kept lightweight (no chart library) since these are single
 * numbers, not series data.
 *
 * Implementation note: rather than animating a native `text` prop directly
 * (fragile across Reanimated versions and TS typings), this drives a shared
 * value on the UI thread and mirrors its rounded value back into React state
 * via runOnJS, so the actual <Text> render is a normal React update.
 */
export function AnimatedNumber({
  value,
  suffix = '',
  duration = 900,
  ...textProps
}: AnimatedNumberProps) {
  const animatedValue = useSharedValue(0);
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    animatedValue.value = 0;
    animatedValue.value = withTiming(value, {
      duration,
      easing: Easing.out(Easing.cubic),
    });
  }, [value, duration, animatedValue]);

  useAnimatedReaction(
    () => Math.round(animatedValue.value),
    (rounded, previous) => {
      if (rounded !== previous) {
        runOnJS(setDisplayValue)(rounded);
      }
    },
    []
  );

  return (
    <Text {...textProps}>
      {displayValue}
      {suffix}
    </Text>
  );
}
