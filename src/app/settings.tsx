import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';

import { Colors } from '@/constants/theme';
import { useCommunity } from '@/hooks/useCommunity';
import { useExportData } from '@/hooks/useExportData';
import { useProfile } from '@/hooks/useProfile';
import { logout } from '@/lib/auth';

function SettingsRow({
  icon,
  label,
  value,
  onPress,
  isLoading,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value?: string;
  onPress?: () => void;
  isLoading?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress || isLoading}
      className="flex-row items-center justify-between rounded-card bg-card px-4 py-4 active:opacity-70"
    >
      <View className="flex-row items-center gap-3">
        <Ionicons name={icon} size={20} color={Colors.muted} />
        <Text className="text-base text-white">{label}</Text>
      </View>
      <View className="flex-row items-center gap-2">
        {value ? <Text className="text-sm text-muted">{value}</Text> : null}
        {onPress ? <Ionicons name="chevron-forward" size={18} color={Colors.muted} /> : null}
      </View>
    </Pressable>
  );
}

export default function SettingsScreen() {
  const { data: profile } = useProfile();
  const { data: community } = useCommunity();
  const exportData = useExportData();

  const handleExport = () => {
    exportData.mutate(undefined, {
      onError: () => {
        Alert.alert('Export failed', 'Could not export your data. Please try again.');
      },
    });
  };

  const handleLogout = () => {
    Alert.alert('Log out?', 'You can log back in anytime.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log Out', style: 'destructive', onPress: () => logout() },
    ]);
  };

  return (
    <ScrollView className="flex-1 bg-background px-6 pt-16" contentContainerClassName="pb-12">
      <View className="mb-6 flex-row items-center gap-3">
        <Pressable onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={24} color={Colors.text} />
        </Pressable>
        <Text className="text-2xl font-bold text-white">Settings</Text>
      </View>

      <Text className="mb-2 text-sm font-semibold text-muted">Account</Text>
      <View className="mb-6 gap-2">
        <SettingsRow
          icon="person-circle"
          label="Edit Profile"
          onPress={() => router.push('/edit-profile')}
        />
      </View>

      <Text className="mb-2 text-sm font-semibold text-muted">Community</Text>
      <View className="mb-6 gap-2">
        {profile?.community_id && community ? (
          <SettingsRow
            icon="people"
            label={community.name}
            value="View"
            onPress={() => router.push('/community/detail')}
          />
        ) : (
          <SettingsRow
            icon="people"
            label="Join a Community"
            onPress={() => router.push('/community/setup')}
          />
        )}
      </View>

      <Text className="mb-2 text-sm font-semibold text-muted">Privacy</Text>
      <View className="mb-6 gap-2">
        <SettingsRow
          icon="eye"
          label="Who can see my profile"
          value="Anyone signed in"
          onPress={() =>
            Alert.alert(
              'Profile Visibility',
              'Your name, username, Elo rating, match history, and achievements are visible to any signed-in user — similar to a leaderboard app like Chess.com. Your email and password are never shown to other users.'
            )
          }
        />
        <SettingsRow
          icon="lock-closed"
          label="Data & Security"
          onPress={() =>
            Alert.alert(
              'Data & Security',
              'Passwords are securely hashed and never visible to anyone, including the app developer. Your email is private and only used for login and password recovery.'
            )
          }
        />
      </View>

      <Text className="mb-2 text-sm font-semibold text-muted">Your Data</Text>
      <View className="mb-6 gap-2">
        <SettingsRow
          icon="download"
          label="Export Data"
          value={exportData.isPending ? 'Exporting…' : undefined}
          isLoading={exportData.isPending}
          onPress={handleExport}
        />
      </View>
      <Text className="mb-6 -mt-4 text-xs text-muted">
        Downloads a JSON file with your profile, match history, friendships, and achievements.
      </Text>

      <Text className="mb-2 text-sm font-semibold text-muted">About</Text>
      <View className="mb-6 gap-2">
        <SettingsRow icon="information-circle" label="Version" value="1.0.0" />
        <SettingsRow
          icon="tennisball"
          label="ServeAce"
          value="Built for Table Tennis Enthusiasts"
        />
      </View>

      <Pressable
        onPress={handleLogout}
        className="items-center rounded-card bg-card px-4 py-4 active:opacity-70"
      >
        <Text className="text-base font-semibold text-danger">Log Out</Text>
      </Pressable>
    </ScrollView>
  );
}
