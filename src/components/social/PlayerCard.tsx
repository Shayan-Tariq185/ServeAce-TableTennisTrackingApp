import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { Avatar } from '@/components/ui/Avatar';
import { PressableScale } from '@/components/ui/PressableScale';
import type { Profile } from '@/types/profile';

type PlayerCardProps = {
  profile: Profile;
  action?: React.ReactNode;
  statusLabel?: string;
  statusColorClassName?: string;
  navigable?: boolean;
};

export function PlayerCard({
  profile,
  action,
  statusLabel,
  statusColorClassName = 'bg-primary',
  navigable = true,
}: PlayerCardProps) {
  return (
    <View className="flex-row items-center rounded-card bg-surface p-4">
      <PressableScale
        className="flex-1 flex-row items-center"
        disabled={!navigable}
        scaleTo={0.98}
        onPress={() => router.push(`/player/${profile.id}`)}
      >
        <Avatar fullName={profile.full_name} avatarUrl={profile.avatar_url} size={48} />

        <View className="ml-3 flex-1">
          <Text className="text-base font-semibold text-text">{profile.full_name}</Text>
          <Text className="text-sm text-text-secondary">@{profile.username}</Text>
          {statusLabel ? (
            <View className="mt-1 flex-row items-center gap-1.5">
              <View className={`h-1.5 w-1.5 rounded-full ${statusColorClassName}`} />
              <Text className="text-xs text-text-tertiary">{statusLabel}</Text>
            </View>
          ) : null}
        </View>
      </PressableScale>

      {action}
    </View>
  );
}
