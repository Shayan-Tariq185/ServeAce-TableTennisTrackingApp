import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

import { Button } from '@/components/ui/Button';
import { PressableScale } from '@/components/ui/PressableScale';
import { Colors } from '@/constants/theme';
import { useCreateCommunity, useJoinCommunity } from '@/hooks/useCommunity';
import { CommunityError } from '@/lib/community';

type Tab = 'join' | 'create';

export default function CommunitySetupScreen() {
  const [activeTab, setActiveTab] = useState<Tab>('join');
  const [inviteCode, setInviteCode] = useState('');
  const [communityName, setCommunityName] = useState('');
  const [error, setError] = useState<string | null>(null);

  const joinCommunity = useJoinCommunity();
  const createCommunity = useCreateCommunity();

  const handleJoin = async () => {
    if (!inviteCode.trim()) {
      setError('Please enter an invite code.');
      return;
    }
    setError(null);
    try {
      await joinCommunity.mutateAsync(inviteCode.trim());
      router.replace('/(tabs)/home');
    } catch (err) {
      setError(err instanceof CommunityError ? err.message : 'Something went wrong.');
    }
  };

  const handleCreate = async () => {
    if (!communityName.trim() || communityName.trim().length < 3) {
      setError('Community name must be at least 3 characters.');
      return;
    }
    setError(null);
    try {
      await createCommunity.mutateAsync(communityName.trim());
      router.replace('/(tabs)/home');
    } catch (err) {
      setError(err instanceof CommunityError ? err.message : 'Something went wrong.');
    }
  };

  const handleSkip = () => {
    router.replace('/(tabs)/home');
  };

  return (
    <KeyboardAwareScrollView
      className="flex-1 bg-background"
      contentContainerClassName="px-6 py-16"
      bottomOffset={40}
    >
      {/* Header */}
      <View className="mb-8 items-center">
        <Text style={{ fontSize: 48 }} className="mb-4">
          🏓
        </Text>
        <Text className="text-2xl font-bold text-text">Join a Community</Text>
        <Text className="mt-2 text-center text-sm" style={{ color: Colors.textSecondary }}>
          Communities give you a shared leaderboard with your club or university.
        </Text>
      </View>

      {/* Tab switcher */}
      <View
        className="mb-6 flex-row rounded-xl p-1"
        style={{
          backgroundColor: Colors.surface,
          borderWidth: 1,
          borderColor: Colors.borderSubtle,
        }}
      >
        <Pressable
          onPress={() => {
            setActiveTab('join');
            setError(null);
          }}
          className="flex-1 items-center rounded-lg py-2.5"
          style={{
            backgroundColor: activeTab === 'join' ? Colors.raised : 'transparent',
          }}
        >
          <Text
            className="text-sm font-semibold"
            style={{ color: activeTab === 'join' ? Colors.text : Colors.textSecondary }}
          >
            Join Existing
          </Text>
        </Pressable>
        <Pressable
          onPress={() => {
            setActiveTab('create');
            setError(null);
          }}
          className="flex-1 items-center rounded-lg py-2.5"
          style={{
            backgroundColor: activeTab === 'create' ? Colors.raised : 'transparent',
          }}
        >
          <Text
            className="text-sm font-semibold"
            style={{ color: activeTab === 'create' ? Colors.text : Colors.textSecondary }}
          >
            Create New
          </Text>
        </Pressable>
      </View>

      {/* Tab content */}
      <View
        className="mb-4 rounded-xl p-5"
        style={{
          backgroundColor: Colors.surface,
          borderWidth: 1,
          borderColor: Colors.borderSubtle,
        }}
      >
        {activeTab === 'join' ? (
          <>
            <Text
              className="mb-1 text-xs font-semibold tracking-wide"
              style={{ color: Colors.textSecondary }}
            >
              INVITE CODE
            </Text>
            <Text className="mb-3 text-xs" style={{ color: Colors.textTertiary }}>
              Ask your community admin for the invite code.
            </Text>
            <TextInput
              value={inviteCode}
              onChangeText={(t) => {
                setInviteCode(t.toUpperCase());
                setError(null);
              }}
              placeholder="e.g. FAST2024"
              placeholderTextColor={Colors.textTertiary}
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={8}
              className="mb-4 rounded-card py-4 px-4 text-center text-2xl font-bold tracking-widest text-text"
              style={{
                backgroundColor: Colors.sunken,
                borderWidth: 1,
                borderColor: Colors.borderSubtle,
                letterSpacing: 6,
              }}
            />
            {error ? <Text className="mb-3 text-sm text-danger">{error}</Text> : null}
            <Button
              label="Join Community"
              onPress={handleJoin}
              isLoading={joinCommunity.isPending}
            />
          </>
        ) : (
          <>
            <Text
              className="mb-1 text-xs font-semibold tracking-wide"
              style={{ color: Colors.textSecondary }}
            >
              COMMUNITY NAME
            </Text>
            <Text className="mb-3 text-xs" style={{ color: Colors.textTertiary }}>
              An invite code will be generated for you to share.
            </Text>
            <TextInput
              value={communityName}
              onChangeText={(t) => {
                setCommunityName(t);
                setError(null);
              }}
              placeholder="e.g. FAST-NUCES Islamabad"
              placeholderTextColor={Colors.textTertiary}
              maxLength={50}
              className="mb-4 rounded-card py-4 px-4 text-base text-text"
              style={{
                backgroundColor: Colors.sunken,
                borderWidth: 1,
                borderColor: Colors.borderSubtle,
              }}
            />
            {error ? <Text className="mb-3 text-sm text-danger">{error}</Text> : null}
            <Button
              label="Create Community"
              onPress={handleCreate}
              isLoading={createCommunity.isPending}
            />
          </>
        )}
      </View>

      {/* Skip option */}
      <PressableScale scaleTo={0.97} onPress={handleSkip} className="items-center py-3">
        <Text className="text-sm" style={{ color: Colors.textSecondary }}>
          Skip for now — you won&apos;t appear on any leaderboard
        </Text>
      </PressableScale>
    </KeyboardAwareScrollView>
  );
}
