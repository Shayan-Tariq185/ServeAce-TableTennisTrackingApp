import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, Text, View } from 'react-native';

import { PressableScale } from '@/components/ui/PressableScale';
import { Colors } from '@/constants/theme';
import { useCommunity, useCommunityMemberCount, useLeaveCommunity } from '@/hooks/useCommunity';
import { useProfile } from '@/hooks/useProfile';

export default function CommunityDetailScreen() {
  const { data: profile } = useProfile();
  const { data: community, isLoading } = useCommunity();
  const { data: memberCount } = useCommunityMemberCount(profile?.community_id ?? null);
  const leaveCommunity = useLeaveCommunity();
  const [isRevealed, setIsRevealed] = useState(false);

  const isCreator = community?.created_by === profile?.id;

  const handleCopyCode = async () => {
    if (!community?.invite_code) return;
    await Clipboard.setStringAsync(community.invite_code);
    Alert.alert('Copied!', `Invite code "${community.invite_code}" copied to clipboard.`);
  };

  const handleLeave = () => {
    Alert.alert(
      'Leave Community?',
      `You'll be removed from ${community?.name}'s leaderboard. Your match history and global Elo stay intact. You can join another community anytime.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Leave',
          style: 'destructive',
          onPress: async () => {
            try {
              await leaveCommunity.mutateAsync();
              router.back();
            } catch {
              Alert.alert('Error', 'Could not leave community. Please try again.');
            }
          },
        },
      ]
    );
  };

  if (isLoading || !community) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator color={Colors.primary} />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-background px-5 pt-16">
      <View className="mb-6 flex-row items-center gap-3">
        <PressableScale scaleTo={0.9} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={24} color={Colors.text} />
        </PressableScale>
        <Text className="text-xl font-bold text-text">My Community</Text>
      </View>

      {/* Community card */}
      <View
        className="mb-4 rounded-xl p-5"
        style={{
          backgroundColor: Colors.surface,
          borderWidth: 1,
          borderColor: Colors.borderSubtle,
        }}
      >
        <View className="mb-4 flex-row items-center gap-3">
          <View
            className="h-12 w-12 items-center justify-center rounded-xl"
            style={{ backgroundColor: Colors.primaryDim }}
          >
            <Text style={{ fontSize: 22 }}>🏓</Text>
          </View>
          <View className="flex-1">
            <Text className="text-lg font-bold text-text">{community.name}</Text>
            <Text className="text-xs" style={{ color: Colors.textTertiary }}>
              {memberCount ?? '—'} member{(memberCount ?? 0) !== 1 ? 's' : ''}
            </Text>
          </View>
          {isCreator ? (
            <View
              className="rounded-full px-2.5 py-1"
              style={{ backgroundColor: `${Colors.warning}20` }}
            >
              <Text className="text-xs font-semibold" style={{ color: Colors.warning }}>
                Admin
              </Text>
            </View>
          ) : null}
        </View>

        <View
          className="flex-row justify-between border-t pt-4"
          style={{ borderColor: Colors.borderSubtle }}
        >
          <View>
            <Text className="text-xs" style={{ color: Colors.textTertiary }}>
              Community Elo
            </Text>
            <Text className="text-xl font-bold text-primary">{profile?.community_elo ?? 1200}</Text>
          </View>
          <View className="items-end">
            <Text className="text-xs" style={{ color: Colors.textTertiary }}>
              Joined
            </Text>
            <Text className="text-sm font-medium text-text">
              {profile?.community_joined_at
                ? new Date(profile.community_joined_at).toLocaleDateString(undefined, {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })
                : '—'}
            </Text>
          </View>
        </View>
      </View>

      {/* Invite code — only shown to the creator */}
      {isCreator ? (
        <PressableScale
          scaleTo={0.98}
          onPress={() => (isRevealed ? handleCopyCode() : setIsRevealed(true))}
          className="mb-4 flex-row items-center justify-between rounded-xl p-4"
          style={{
            backgroundColor: Colors.surface,
            borderWidth: 1,
            borderColor: Colors.borderSubtle,
          }}
        >
          <View>
            <Text
              className="text-xs font-semibold tracking-wide"
              style={{ color: Colors.textSecondary }}
            >
              INVITE CODE
            </Text>
            <Text className="mt-1 text-2xl font-bold tracking-widest text-text">
              {isRevealed ? community.invite_code : '••••••••'}
            </Text>
            <Text className="mt-0.5 text-xs" style={{ color: Colors.textTertiary }}>
              {isRevealed ? 'Tap again to copy' : 'Tap to reveal'}
            </Text>
          </View>
          <Ionicons name="copy-outline" size={20} color={Colors.primary} />
        </PressableScale>
      ) : null}

      {/* Leave */}
      <PressableScale
        scaleTo={0.97}
        onPress={handleLeave}
        className="items-center rounded-xl py-4"
        style={{
          backgroundColor: `${Colors.danger}15`,
          borderWidth: 1,
          borderColor: `${Colors.danger}30`,
        }}
      >
        <Text className="text-sm font-semibold text-danger">Leave Community</Text>
      </PressableScale>
    </View>
  );
}
