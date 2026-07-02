import { Ionicons } from '@expo/vector-icons';
import { Pressable, Text, View } from 'react-native';
import Animated, { FadeIn, FadeOut, SlideInDown, SlideOutDown } from 'react-native-reanimated';

import { Colors } from '@/constants/theme';
import type { MatchFormat } from '@/types/match';

type FormatPickerSheetProps = {
  visible: boolean;
  opponentName: string;
  isPrivate?: boolean;
  onSelect: (format: MatchFormat | null) => void;
};

export function FormatPickerSheet({
  visible,
  opponentName,
  isPrivate = false,
  onSelect,
}: FormatPickerSheetProps) {
  if (!visible) return null;

  return (
    <Animated.View
      entering={FadeIn.duration(150)}
      exiting={FadeOut.duration(150)}
      className="absolute inset-0 items-end justify-end bg-black/60"
    >
      <Pressable className="absolute inset-0" onPress={() => onSelect(null)} />

      <Animated.View
        entering={SlideInDown.duration(220)}
        exiting={SlideOutDown.duration(180)}
        className="w-full rounded-t-3xl bg-surface px-5 pb-10 pt-5"
        style={{ borderTopWidth: 1, borderColor: Colors.borderSubtle }}
      >
        <Text className="mb-1 text-center text-sm text-text-secondary">Match format vs</Text>
        <Text className="mb-2 text-center text-lg font-semibold text-text">{opponentName}</Text>

        {/* Private badge — shows clearly so user knows what they're starting */}
        {isPrivate ? (
          <View
            className="mb-4 flex-row items-center justify-center gap-1.5 rounded-full px-3 py-1 self-center"
            style={{ backgroundColor: `${Colors.violet}20` }}
          >
            <Ionicons name="lock-closed" size={12} color={Colors.violet} />
            <Text className="text-xs font-semibold" style={{ color: Colors.violet }}>
              Private — no Elo change
            </Text>
          </View>
        ) : (
          <View className="mb-4" />
        )}

        <View className="gap-3">
          <Pressable
            onPress={() => onSelect('bo1')}
            className="items-center rounded-card bg-raised py-4 active:opacity-70"
          >
            <Text className="text-base font-semibold text-text">Single Match</Text>
            <Text className="mt-0.5 text-xs text-text-secondary">One set decides it</Text>
          </Pressable>
          <Pressable
            onPress={() => onSelect('bo3')}
            className="items-center rounded-card bg-raised py-4 active:opacity-70"
          >
            <Text className="text-base font-semibold text-text">Best of 3</Text>
            <Text className="mt-0.5 text-xs text-text-secondary">First to win 2 sets</Text>
          </Pressable>
          <Pressable
            onPress={() => onSelect('bo5')}
            className="items-center rounded-card bg-raised py-4 active:opacity-70"
          >
            <Text className="text-base font-semibold text-text">Best of 5</Text>
            <Text className="mt-0.5 text-xs text-text-secondary">First to win 3 sets</Text>
          </Pressable>
        </View>

        <Pressable onPress={() => onSelect(null)} className="mt-4 items-center py-3">
          <Text className="text-sm font-medium text-text-secondary">Cancel</Text>
        </Pressable>
      </Animated.View>
    </Animated.View>
  );
}
