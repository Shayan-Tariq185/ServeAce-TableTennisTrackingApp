import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, Pressable } from 'react-native';

type IconButtonProps = {
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  backgroundColorClassName?: string;
  onPress: () => void;
  isLoading?: boolean;
};

export function IconButton({
  icon,
  color,
  backgroundColorClassName = 'bg-white/10',
  onPress,
  isLoading = false,
}: IconButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={isLoading}
      className={`h-9 w-9 items-center justify-center rounded-full ${backgroundColorClassName} ${
        isLoading ? 'opacity-50' : 'active:opacity-70'
      }`}
    >
      {isLoading ? (
        <ActivityIndicator size="small" color={color} />
      ) : (
        <Ionicons name={icon} size={18} color={color} />
      )}
    </Pressable>
  );
}
