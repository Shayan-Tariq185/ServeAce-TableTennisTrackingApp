import { Ionicons } from '@expo/vector-icons';
import { Text, View } from 'react-native';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';

import { Colors } from '@/constants/theme';
import type { AchievementWithStatus } from '@/types/achievement';

function AchievementTile({
  achievement,
  index,
}: {
  achievement: AchievementWithStatus;
  index: number;
}) {
  const iconName = (achievement.icon || 'ribbon') as keyof typeof Ionicons.glyphMap;

  return (
    <Animated.View
      entering={
        achievement.isUnlocked
          ? ZoomIn.delay(index * 40)
              .duration(400)
              .springify()
              .damping(14)
          : FadeInDown.delay(index * 30).duration(300)
      }
      className={`w-[31%] items-center rounded-card p-3 ${
        achievement.isUnlocked ? 'bg-card' : 'bg-card/40'
      }`}
    >
      <View
        className={`mb-2 h-12 w-12 items-center justify-center rounded-full ${
          achievement.isUnlocked ? 'bg-primary/20' : 'bg-muted/10'
        }`}
      >
        <Ionicons
          name={achievement.isUnlocked ? iconName : 'lock-closed'}
          size={22}
          color={achievement.isUnlocked ? Colors.primary : Colors.muted}
        />
      </View>
      <Text
        className={`text-center text-xs font-semibold ${
          achievement.isUnlocked ? 'text-white' : 'text-muted'
        }`}
        numberOfLines={2}
      >
        {achievement.title}
      </Text>
    </Animated.View>
  );
}

export function AchievementGrid({ achievements }: { achievements: AchievementWithStatus[] }) {
  if (achievements.length === 0) {
    return <Text className="text-sm text-muted">No achievements available yet.</Text>;
  }

  return (
    <View className="flex-row flex-wrap justify-between gap-y-3">
      {achievements.map((achievement, index) => (
        <AchievementTile key={achievement.id} achievement={achievement} index={index} />
      ))}
    </View>
  );
}
