import { Image, Text, View } from 'react-native';

type AvatarProps = {
  fullName: string;
  avatarUrl?: string | null;
  /** Pixel size for both width and height (square, circular). */
  size?: number;
};

export function Avatar({ fullName, avatarUrl, size = 48 }: AvatarProps) {
  const initials = fullName
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <View
      className="items-center justify-center overflow-hidden rounded-full bg-secondary/20"
      style={{ width: size, height: size }}
    >
      {avatarUrl ? (
        <Image source={{ uri: avatarUrl }} style={{ width: size, height: size }} />
      ) : (
        <Text className="font-bold text-secondary" style={{ fontSize: size * 0.36 }}>
          {initials}
        </Text>
      )}
    </View>
  );
}
