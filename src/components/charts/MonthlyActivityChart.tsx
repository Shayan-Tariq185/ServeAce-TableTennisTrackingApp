import { Text, View } from 'react-native';

import type { MonthlyActivityPoint } from '@/lib/statistics';

const MAX_BAR_HEIGHT = 100;

export function MonthlyActivityChart({ data }: { data: MonthlyActivityPoint[] }) {
  const maxCount = Math.max(...data.map((d) => d.matchCount), 1);

  return (
    <View className="flex-row items-end justify-between" style={{ height: MAX_BAR_HEIGHT + 28 }}>
      {data.map((point) => {
        const barHeight =
          point.matchCount === 0 ? 4 : Math.max((point.matchCount / maxCount) * MAX_BAR_HEIGHT, 6);
        return (
          <View key={point.label} className="flex-1 items-center">
            <Text className="mb-1 text-xs font-semibold text-white">
              {point.matchCount > 0 ? point.matchCount : ''}
            </Text>
            <View
              className={`w-6 rounded-full ${point.matchCount > 0 ? 'bg-secondary' : 'bg-card'}`}
              style={{ height: barHeight }}
            />
            <Text className="mt-2 text-xs text-muted">{point.label}</Text>
          </View>
        );
      })}
    </View>
  );
}
