import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';

import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { PressableScale } from '@/components/ui/PressableScale';
import { FormatPickerSheet } from '@/components/match/FormatPickerSheet';
import { PlayerCard } from '@/components/social/PlayerCard';
import { Colors } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import {
  useAvailableCommunityMembers,
  useClearAvailability,
  useSetAvailability,
} from '@/hooks/useAvailability';
import { useCommunityMembers } from '@/hooks/useCommunity';
import { useFriendships } from '@/hooks/useFriends';
import { useProfile } from '@/hooks/useProfile';
import { createMatch } from '@/lib/matches';
import type { MatchFormat } from '@/types/match';
import type { Profile } from '@/types/profile';

const DURATIONS = [
  { label: '30 min', minutes: 30 },
  { label: '1 hour', minutes: 60 },
  { label: '2 hours', minutes: 120 },
];

type MatchMode = 'quick' | 'private' | null;

export default function PlayScreen() {
  const { user } = useAuth();
  const { data: profile } = useProfile();
  const { data: communityMembers, isLoading: isLoadingMembers } = useCommunityMembers();
  const { data: availableMembers } = useAvailableCommunityMembers();
  const { data: friendships } = useFriendships();

  const setAvailability = useSetAvailability();
  const clearAvailability = useClearAvailability();

  const [selectedDuration, setSelectedDuration] = useState(60);
  const [matchMode, setMatchMode] = useState<MatchMode>(null);
  const [matchOpponent, setMatchOpponent] = useState<Profile | null>(null);
  const [isStartingMatch, setIsStartingMatch] = useState(false);

  const hasCommunity = !!profile?.community_id;

  const isStillActive =
    profile?.is_available &&
    profile?.available_until &&
    new Date(profile.available_until).getTime() > Date.now();

  // Connections = manually added people outside your community
  const connections =
    friendships?.filter((f) => f.status === 'accepted').map((f) => f.otherProfile) ?? [];

  // Private Match opponent pool = community members + outside connections
  const privateMatchOpponents = [
    ...(communityMembers ?? []),
    ...connections.filter((c) => !(communityMembers ?? []).some((m) => m.id === c.id)),
  ];

  const handleSelectMode = (mode: MatchMode) => {
    setMatchMode(mode);
    setMatchOpponent(null);
  };

  const handleSelectOpponent = (opponent: Profile) => {
    setMatchOpponent(opponent);
  };

  const handleStartMatch = async (format: MatchFormat | null) => {
    if (!format || !matchOpponent || !user) {
      setMatchOpponent(null);
      return;
    }

    const isPrivate = matchMode === 'private';
    setIsStartingMatch(true);
    try {
      const matchId = await createMatch(user.id, matchOpponent.id, format, isPrivate);
      setMatchOpponent(null);
      setMatchMode(null);
      router.push(`/match/${matchId}/scoreboard`);
    } catch {
      Alert.alert('Could not start match', 'Please try again.');
    } finally {
      setIsStartingMatch(false);
    }
  };

  const handleBack = () => {
    setMatchMode(null);
    setMatchOpponent(null);
  };

  // ── Opponent picker (shown after choosing Quick or Private) ──
  if (matchMode !== null) {
    const isQuick = matchMode === 'quick';
    const opponents = isQuick ? (communityMembers ?? []) : privateMatchOpponents;

    return (
      <View className="flex-1 bg-background">
        <View className="px-5 pt-14 pb-4">
          <View className="mb-2 flex-row items-center gap-3">
            <PressableScale scaleTo={0.9} onPress={handleBack}>
              <Ionicons name="chevron-back" size={24} color={Colors.text} />
            </PressableScale>
            <View className="flex-1">
              <Text className="text-xl font-bold text-text">
                {isQuick ? 'Quick Match' : 'Private Match'}
              </Text>
              <Text className="text-xs" style={{ color: Colors.textTertiary }}>
                {isQuick
                  ? 'Community members — affects Elo'
                  : 'No Elo change · personal record only'}
              </Text>
            </View>
            {!isQuick ? (
              <View
                className="flex-row items-center gap-1 rounded-full px-2.5 py-1"
                style={{ backgroundColor: `${Colors.violet}20` }}
              >
                <Ionicons name="lock-closed" size={11} color={Colors.violet} />
                <Text className="text-xs font-semibold" style={{ color: Colors.violet }}>
                  Private
                </Text>
              </View>
            ) : null}
          </View>

          {/* For private match, show a section header if connections are mixed in */}
          {!isQuick && connections.length > 0 && (communityMembers ?? []).length > 0 ? (
            <Text className="mt-1 text-xs" style={{ color: Colors.textTertiary }}>
              Community members + your outside connections
            </Text>
          ) : null}
        </View>

        {isLoadingMembers ? (
          <ActivityIndicator color={Colors.primary} className="mt-10" />
        ) : opponents.length === 0 ? (
          <View className="flex-1 items-center justify-center px-8">
            {isQuick && !hasCommunity ? (
              <>
                <Text className="mb-2 text-center text-base font-semibold text-text">
                  No community yet
                </Text>
                <Text className="mb-6 text-center text-sm" style={{ color: Colors.textSecondary }}>
                  Quick Match is only available with community members. Join a community first.
                </Text>
                <PressableScale
                  scaleTo={0.97}
                  onPress={() => router.push('/community/setup')}
                  className="rounded-xl px-6 py-3"
                  style={{ backgroundColor: Colors.primary }}
                >
                  <Text className="font-bold" style={{ color: '#062B1D' }}>
                    Join a Community
                  </Text>
                </PressableScale>
              </>
            ) : (
              <Text className="text-center text-sm" style={{ color: Colors.textTertiary }}>
                {isQuick
                  ? 'No other community members yet. Share your invite code to grow your community.'
                  : 'No one to play with yet. Add connections from the Connections tab.'}
              </Text>
            )}
          </View>
        ) : (
          <FlatList
            data={opponents}
            keyExtractor={(item) => item.id}
            contentContainerClassName="gap-3 px-5 pb-10"
            renderItem={({ item }) => {
              // Show a "community" vs "connection" indicator for private match
              const isCommunityMember = (communityMembers ?? []).some((m) => m.id === item.id);
              const statusLabel = !isQuick
                ? isCommunityMember
                  ? 'Community member'
                  : 'Connection'
                : undefined;

              return (
                <PlayerCard
                  profile={item}
                  navigable={false}
                  statusLabel={statusLabel}
                  statusColorClassName={isCommunityMember ? 'bg-primary' : 'bg-violet'}
                  action={
                    <IconButton
                      icon={isQuick ? 'tennisball' : 'lock-closed'}
                      color={isQuick ? Colors.primary : Colors.violet}
                      backgroundColorClassName={isQuick ? 'bg-primary/15' : 'bg-violet/15'}
                      onPress={() => handleSelectOpponent(item)}
                    />
                  }
                />
              );
            }}
          />
        )}

        <FormatPickerSheet
          visible={matchOpponent !== null || isStartingMatch}
          opponentName={matchOpponent?.full_name ?? ''}
          isPrivate={matchMode === 'private'}
          onSelect={handleStartMatch}
        />
      </View>
    );
  }

  // ── Main play screen ──
  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerClassName="px-5 pt-14 pb-12"
      showsVerticalScrollIndicator={false}
    >
      <Text className="mb-1 text-2xl font-bold text-text">Play</Text>
      <Text className="mb-6 text-sm" style={{ color: Colors.textTertiary }}>
        Start a match or let your community know you&apos;re free.
      </Text>

      {/* Two primary match mode cards */}
      <View className="mb-6 gap-3">
        {/* Quick Match */}
        <PressableScale
          scaleTo={0.97}
          onPress={() => handleSelectMode('quick')}
          className="overflow-hidden rounded-xl"
        >
          <View
            className="flex-row items-center justify-between px-5 py-5"
            style={{
              backgroundColor: Colors.primaryDim,
              borderWidth: 1,
              borderColor: `${Colors.primary}30`,
            }}
          >
            <View className="flex-row items-center gap-4">
              <View
                className="h-12 w-12 items-center justify-center rounded-xl"
                style={{ backgroundColor: `${Colors.primary}25` }}
              >
                <Text style={{ fontSize: 22 }}>🏓</Text>
              </View>
              <View>
                <Text className="text-base font-bold text-text">Quick Match</Text>
                <Text className="text-xs" style={{ color: Colors.textSecondary }}>
                  Community members · affects Elo
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={20} color={Colors.primary} />
          </View>
        </PressableScale>

        {/* Private Match */}
        <PressableScale
          scaleTo={0.97}
          onPress={() => handleSelectMode('private')}
          className="overflow-hidden rounded-xl"
        >
          <View
            className="flex-row items-center justify-between px-5 py-5"
            style={{
              backgroundColor: `${Colors.violet}12`,
              borderWidth: 1,
              borderColor: `${Colors.violet}30`,
            }}
          >
            <View className="flex-row items-center gap-4">
              <View
                className="h-12 w-12 items-center justify-center rounded-xl"
                style={{ backgroundColor: `${Colors.violet}20` }}
              >
                <Ionicons name="lock-closed" size={22} color={Colors.violet} />
              </View>
              <View>
                <Text className="text-base font-bold text-text">Private Match</Text>
                <Text className="text-xs" style={{ color: Colors.textSecondary }}>
                  Anyone · no Elo change · personal record
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={20} color={Colors.violet} />
          </View>
        </PressableScale>
      </View>

      {/* Availability */}
      <Text
        className="mb-2 text-xs font-bold tracking-widest"
        style={{ color: Colors.textSecondary }}
      >
        AVAILABILITY
      </Text>
      <View
        className="mb-6 rounded-xl p-4"
        style={{
          backgroundColor: Colors.surface,
          borderWidth: 1,
          borderColor: Colors.borderSubtle,
        }}
      >
        {isStillActive ? (
          <View>
            <View className="mb-2 flex-row items-center gap-2">
              <View className="h-2 w-2 rounded-full bg-primary" />
              <Text className="text-sm font-semibold text-text">
                You&apos;re available to your community
              </Text>
            </View>
            <Text className="mb-3 text-xs" style={{ color: Colors.textSecondary }}>
              Until{' '}
              {new Date(profile!.available_until!).toLocaleTimeString([], {
                hour: 'numeric',
                minute: '2-digit',
              })}
            </Text>
            <Button
              label="Stop Being Available"
              variant="secondary"
              isLoading={clearAvailability.isPending}
              onPress={() => clearAvailability.mutate()}
            />
          </View>
        ) : (
          <View>
            <Text className="mb-1 text-sm font-semibold text-text">
              Let your community know you&apos;re free
            </Text>
            <Text className="mb-3 text-xs" style={{ color: Colors.textTertiary }}>
              {hasCommunity
                ? "All community members will see you're available."
                : 'Join a community for others to see your availability.'}
            </Text>
            <View className="mb-4 flex-row gap-2">
              {DURATIONS.map((duration) => (
                <Pressable
                  key={duration.minutes}
                  onPress={() => setSelectedDuration(duration.minutes)}
                  className="flex-1 items-center rounded-xl py-2.5"
                  style={{
                    borderWidth: 1,
                    borderColor:
                      selectedDuration === duration.minutes ? Colors.primary : Colors.borderSubtle,
                    backgroundColor:
                      selectedDuration === duration.minutes ? Colors.primaryDim : Colors.background,
                  }}
                >
                  <Text
                    className="text-xs font-medium"
                    style={{
                      color:
                        selectedDuration === duration.minutes
                          ? Colors.primary
                          : Colors.textSecondary,
                    }}
                  >
                    {duration.label}
                  </Text>
                </Pressable>
              ))}
            </View>
            <Button
              label="Set Available"
              isLoading={setAvailability.isPending}
              onPress={() => setAvailability.mutate(selectedDuration)}
            />
          </View>
        )}
      </View>

      {/* Community members who are available right now */}
      {hasCommunity && (availableMembers ?? []).length > 0 ? (
        <>
          <Text
            className="mb-2 text-xs font-bold tracking-widest"
            style={{ color: Colors.textSecondary }}
          >
            AVAILABLE NOW
          </Text>
          <FlatList
            data={availableMembers}
            keyExtractor={(item) => item.id}
            scrollEnabled={false}
            contentContainerClassName="gap-3"
            renderItem={({ item }) => (
              <PlayerCard
                profile={item}
                statusLabel="Available"
                action={
                  <IconButton
                    icon="tennisball"
                    color={Colors.primary}
                    backgroundColorClassName="bg-primary/15"
                    onPress={() => {
                      setMatchMode('quick');
                      handleSelectOpponent(item);
                    }}
                  />
                }
              />
            )}
          />
        </>
      ) : null}
    </ScrollView>
  );
}
