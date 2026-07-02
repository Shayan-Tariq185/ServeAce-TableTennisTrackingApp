import Animated, { FadeInDown } from 'react-native-reanimated';
import { Text } from 'react-native';

import { AnimatedNumber } from '@/components/ui/AnimatedNumber';
import { Colors } from '@/constants/theme';

type AnimatedStatCardProps = {
  value: number;
  suffix?: string;
  label: string;
  valueColorClassName?: string;
  delay?: number;
};

export function AnimatedStatCard({
  value,
  suffix = '',
  label,
  valueColorClassName = 'text-text',
  delay = 0,
}: AnimatedStatCardProps) {
  return (
    <Animated.View
      entering={FadeInDown.delay(delay).duration(400).springify().damping(16)}
      className="flex-1 items-center rounded-card bg-surface p-5"
      style={{ borderWidth: 1, borderColor: Colors.borderSubtle }}
    >
      <AnimatedNumber
        value={value}
        suffix={suffix}
        className={`text-3xl font-bold ${valueColorClassName}`}
      />
      <Text className="mt-1 text-xs tracking-wide text-text-secondary">{label}</Text>
    </Animated.View>
  );
}
