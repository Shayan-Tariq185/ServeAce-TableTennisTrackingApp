import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { Colors } from '@/constants/theme';
import { useUnreadNotificationCount } from '@/hooks/useNotifications';

export function NotificationBell() {
  const unreadCount = useUnreadNotificationCount();

  return (
    <Pressable
      onPress={() => router.push('/notifications')}
      className="h-10 w-10 items-center justify-center"
    >
      <Ionicons name="notifications" size={24} color={Colors.text} />
      {unreadCount > 0 ? (
        <View className="absolute right-1 top-1 h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1">
          <Text className="text-[10px] font-bold text-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
}
