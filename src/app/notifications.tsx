import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { ActivityIndicator, FlatList, Pressable, Text, View } from 'react-native';

import { Colors } from '@/constants/theme';
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
} from '@/hooks/useNotifications';
import { supabase } from '@/lib/supabase';
import type { AppNotification, NotificationType } from '@/types/social';

const NOTIFICATION_COPY: Record<
  Exclude<NotificationType, 'achievement_unlocked'>,
  { icon: keyof typeof Ionicons.glyphMap; text: string }
> = {
  friend_request: { icon: 'person-add', text: 'sent you a friend request' },
  friend_request_accepted: { icon: 'checkmark-circle', text: 'accepted your friend request' },
};

function timeAgo(isoDate: string) {
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const minutes = Math.floor(diffMs / 60_000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

function SocialNotificationRow({
  notification,
  onPress,
}: {
  notification: AppNotification;
  onPress: () => void;
}) {
  const copy =
    NOTIFICATION_COPY[notification.type as Exclude<NotificationType, 'achievement_unlocked'>];
  const senderId = notification.payload.requester_id ?? notification.payload.recipient_id;

  const { data: senderProfile } = useQuery({
    queryKey: ['notificationSender', senderId],
    queryFn: async () => {
      const { data } = await supabase
        .from('profiles')
        .select('full_name, username')
        .eq('id', senderId)
        .maybeSingle();
      return data;
    },
    enabled: !!senderId,
  });

  return (
    <Pressable
      onPress={onPress}
      className={`flex-row items-center rounded-card p-4 ${
        notification.read ? 'bg-card/50' : 'bg-card'
      }`}
    >
      <View className="h-10 w-10 items-center justify-center rounded-full bg-secondary/15">
        <Ionicons name={copy.icon} size={18} color={Colors.secondary} />
      </View>
      <View className="ml-3 flex-1">
        <Text className="text-sm text-white">
          <Text className="font-semibold">{senderProfile?.full_name ?? 'Someone'}</Text> {copy.text}
        </Text>
        <Text className="mt-0.5 text-xs text-muted">{timeAgo(notification.created_at)}</Text>
      </View>
      {!notification.read ? <View className="h-2 w-2 rounded-full bg-primary" /> : null}
    </Pressable>
  );
}

function AchievementNotificationRow({
  notification,
  onPress,
}: {
  notification: AppNotification;
  onPress: () => void;
}) {
  const achievementId = notification.payload.achievement_id;

  const { data: achievement } = useQuery({
    queryKey: ['notificationAchievement', achievementId],
    queryFn: async () => {
      const { data } = await supabase
        .from('achievements')
        .select('title, icon')
        .eq('id', achievementId)
        .maybeSingle();
      return data;
    },
    enabled: !!achievementId,
  });

  return (
    <Pressable
      onPress={onPress}
      className={`flex-row items-center rounded-card p-4 ${
        notification.read ? 'bg-card/50' : 'bg-card'
      }`}
    >
      <View className="h-10 w-10 items-center justify-center rounded-full bg-primary/15">
        <Ionicons
          name={(achievement?.icon as keyof typeof Ionicons.glyphMap) ?? 'ribbon'}
          size={18}
          color={Colors.primary}
        />
      </View>
      <View className="ml-3 flex-1">
        <Text className="text-sm text-white">
          Achievement unlocked:{' '}
          <Text className="font-semibold">{achievement?.title ?? 'New Achievement'}</Text>
        </Text>
        <Text className="mt-0.5 text-xs text-muted">{timeAgo(notification.created_at)}</Text>
      </View>
      {!notification.read ? <View className="h-2 w-2 rounded-full bg-primary" /> : null}
    </Pressable>
  );
}

function NotificationRow({ notification }: { notification: AppNotification }) {
  const markRead = useMarkNotificationRead();
  const handlePress = () => !notification.read && markRead.mutate(notification.id);

  if (notification.type === 'achievement_unlocked') {
    return <AchievementNotificationRow notification={notification} onPress={handlePress} />;
  }
  return <SocialNotificationRow notification={notification} onPress={handlePress} />;
}

export default function NotificationsScreen() {
  const { data: notifications, isLoading } = useNotifications();
  const markAllRead = useMarkAllNotificationsRead();

  const hasUnread = notifications?.some((n) => !n.read) ?? false;

  return (
    <View className="flex-1 bg-background px-6 pt-16">
      <View className="mb-5 flex-row items-center justify-between">
        <View className="flex-row items-center gap-3">
          <Pressable onPress={() => router.back()}>
            <Ionicons name="chevron-back" size={24} color={Colors.text} />
          </Pressable>
          <Text className="text-2xl font-bold text-white">Notifications</Text>
        </View>
        {hasUnread ? (
          <Pressable onPress={() => markAllRead.mutate()}>
            <Text className="text-sm font-medium text-primary">Mark all read</Text>
          </Pressable>
        ) : null}
      </View>

      {isLoading ? (
        <ActivityIndicator color={Colors.primary} className="mt-6" />
      ) : (
        <FlatList
          data={notifications ?? []}
          keyExtractor={(item) => item.id}
          contentContainerClassName="gap-2 pb-10"
          ListEmptyComponent={
            <Text className="mt-6 text-center text-sm text-muted">
              No notifications yet. Friend requests will show up here.
            </Text>
          }
          renderItem={({ item }) => <NotificationRow notification={item} />}
        />
      )}
    </View>
  );
}
