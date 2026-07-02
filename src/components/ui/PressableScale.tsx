import { Pressable, type PressableProps } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type PressableScaleProps = PressableProps & {
  scaleTo?: number;
  className?: string;
  children?: React.ReactNode;
};

/**
 * Drop-in replacement for Pressable that adds a subtle scale-down on press
 * (0.97 by default, configurable). This is the single cheapest change that
 * makes an app feel physically responsive — right now nothing in the app
 * acknowledges a tap, so this is a global perceived-quality improvement.
 *
 * Uses Reanimated's spring for the scale so the bounce-back feels physical,
 * not mechanical. Exit (release) is faster than entrance (press) — 160ms
 * down, snaps back via spring.
 */
export function PressableScale({
  scaleTo = 0.97,
  onPressIn,
  onPressOut,
  children,
  ...rest
}: PressableScaleProps) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <AnimatedPressable
      style={animatedStyle}
      onPressIn={(e) => {
        scale.value = withSpring(scaleTo, { damping: 18, stiffness: 260 });
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        scale.value = withSpring(1, { damping: 14, stiffness: 220 });
        onPressOut?.(e);
      }}
      {...rest}
    >
      {children}
    </AnimatedPressable>
  );
}
