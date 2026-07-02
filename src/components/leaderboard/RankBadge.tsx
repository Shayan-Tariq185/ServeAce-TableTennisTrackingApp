import { Text, View } from 'react-native';

const RANK_COLORS: Record<number, string> = {
  1: '#FFD700',
  2: '#C0C0C0',
  3: '#CD7F32',
};

export function RankBadge({ rank }: { rank: number }) {
  const medalColor = RANK_COLORS[rank];

  if (medalColor) {
    return (
      <View
        className="h-9 w-9 items-center justify-center rounded-full"
        style={{ backgroundColor: `${medalColor}26` }}
      >
        <Text className="text-sm font-bold" style={{ color: medalColor }}>
          {rank}
        </Text>
      </View>
    );
  }

  return (
    <View className="h-9 w-9 items-center justify-center rounded-full">
      <Text className="text-sm font-semibold text-muted">{rank}</Text>
    </View>
  );
}
