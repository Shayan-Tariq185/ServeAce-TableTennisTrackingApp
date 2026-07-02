import { Text, View } from 'react-native';

type CompletedSet = {
  setNumber: number;
  player1Score: number;
  player2Score: number;
  winner: 1 | 2;
};

export function SetTracker({ sets }: { sets: CompletedSet[] }) {
  if (sets.length === 0) return null;

  return (
    <View className="mb-4 flex-row justify-center gap-2">
      {sets.map((set) => (
        <View key={set.setNumber} className="rounded-xl bg-card px-3 py-1.5">
          <Text className="text-xs font-medium text-muted">
            <Text className={set.winner === 1 ? 'text-primary' : 'text-white'}>
              {set.player1Score}
            </Text>
            {' – '}
            <Text className={set.winner === 2 ? 'text-primary' : 'text-white'}>
              {set.player2Score}
            </Text>
          </Text>
        </View>
      ))}
    </View>
  );
}
