import { Pressable, Text } from 'react-native';

export function ChoiceChip({
  label,
  isSelected,
  onPress,
}: {
  label: string;
  isSelected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      className={`flex-1 items-center rounded-2xl border px-3 py-3 ${
        isSelected ? 'border-primary bg-primary/15' : 'border-muted/20 bg-card'
      }`}
    >
      <Text className={`text-sm font-medium ${isSelected ? 'text-primary' : 'text-muted'}`}>
        {label}
      </Text>
    </Pressable>
  );
}
