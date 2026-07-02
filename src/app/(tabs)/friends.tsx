import { useState } from 'react';
import { ActivityIndicator, FlatList, Text, TextInput, View } from 'react-native';

import { PlayerCard } from '@/components/social/PlayerCard';
import { IconButton } from '@/components/ui/IconButton';
import { Colors } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import {
  useFriendships,
  usePlayerSearch,
  useRemoveFriendship,
  useRespondToFriendRequest,
  useSendFriendRequest,
} from '@/hooks/useFriends';

export default function FriendsScreen() {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');

  const { data: friendships, isLoading: isLoadingFriendships } = useFriendships();
  const { data: searchResults, isLoading: isSearching } = usePlayerSearch(searchQuery);

  const sendRequest = useSendFriendRequest();
  const respondToRequest = useRespondToFriendRequest();
  const removeFriendship = useRemoveFriendship();

  const incomingRequests =
    friendships?.filter((f) => f.status === 'pending' && f.recipient_id === user?.id) ?? [];
  const sentRequests =
    friendships?.filter((f) => f.status === 'pending' && f.requester_id === user?.id) ?? [];
  const acceptedFriends = friendships?.filter((f) => f.status === 'accepted') ?? [];

  const existingFriendshipIds = new Set(friendships?.map((f) => f.otherProfile.id) ?? []);

  const isSearchMode = searchQuery.trim().length >= 2;

  return (
    <View className="flex-1 bg-background px-6 pt-16">
      <Text className="mb-1 text-2xl font-bold text-text">Connections</Text>
      <Text className="mb-4 text-xs" style={{ color: Colors.textTertiary }}>
        For people outside your community..!
      </Text>

      <TextInput
        placeholder="Search by name or username"
        placeholderTextColor={Colors.muted}
        value={searchQuery}
        onChangeText={setSearchQuery}
        autoCapitalize="none"
        autoCorrect={false}
        className="mb-4 rounded-2xl border border-muted/20 bg-card px-4 py-4 text-base text-white"
      />

      {isSearchMode ? (
        <FlatList
          data={searchResults ?? []}
          keyExtractor={(item) => item.id}
          contentContainerClassName="gap-3 pb-10"
          ListEmptyComponent={
            isSearching ? (
              <ActivityIndicator color={Colors.primary} className="mt-6" />
            ) : (
              <Text className="mt-6 text-center text-sm text-muted">No players found.</Text>
            )
          }
          renderItem={({ item }) => {
            const alreadyConnected = existingFriendshipIds.has(item.id);
            return (
              <PlayerCard
                profile={item}
                action={
                  alreadyConnected ? null : (
                    <IconButton
                      icon="person-add"
                      color={Colors.primary}
                      backgroundColorClassName="bg-primary/15"
                      isLoading={sendRequest.isPending}
                      onPress={() => sendRequest.mutate(item.id)}
                    />
                  )
                }
                statusLabel={alreadyConnected ? 'Already connected' : undefined}
              />
            );
          }}
        />
      ) : (
        <FlatList
          data={acceptedFriends}
          keyExtractor={(item) => item.id}
          contentContainerClassName="gap-3 pb-10"
          ListHeaderComponent={
            <View className="mb-2">
              {incomingRequests.length > 0 ? (
                <View className="mb-5 gap-3">
                  <Text className="text-sm font-semibold text-muted">
                    Friend Requests ({incomingRequests.length})
                  </Text>
                  {incomingRequests.map((request) => (
                    <PlayerCard
                      key={request.id}
                      profile={request.otherProfile}
                      action={
                        <View className="flex-row gap-2">
                          <IconButton
                            icon="close"
                            color={Colors.danger}
                            backgroundColorClassName="bg-danger/15"
                            isLoading={respondToRequest.isPending}
                            onPress={() =>
                              respondToRequest.mutate({
                                friendshipId: request.id,
                                response: 'rejected',
                              })
                            }
                          />
                          <IconButton
                            icon="checkmark"
                            color={Colors.primary}
                            backgroundColorClassName="bg-primary/15"
                            isLoading={respondToRequest.isPending}
                            onPress={() =>
                              respondToRequest.mutate({
                                friendshipId: request.id,
                                response: 'accepted',
                              })
                            }
                          />
                        </View>
                      }
                    />
                  ))}
                </View>
              ) : null}

              {sentRequests.length > 0 ? (
                <View className="mb-5 gap-3">
                  <Text className="text-sm font-semibold text-muted">
                    Sent Requests ({sentRequests.length})
                  </Text>
                  {sentRequests.map((request) => (
                    <PlayerCard
                      key={request.id}
                      profile={request.otherProfile}
                      statusLabel="Pending"
                      statusColorClassName="bg-accent"
                      action={
                        <IconButton
                          icon="close"
                          color={Colors.muted}
                          isLoading={removeFriendship.isPending}
                          onPress={() => removeFriendship.mutate(request.id)}
                        />
                      }
                    />
                  ))}
                </View>
              ) : null}

              <Text className="mb-3 text-sm font-semibold text-muted">
                Friends ({acceptedFriends.length})
              </Text>
            </View>
          }
          ListEmptyComponent={
            isLoadingFriendships ? (
              <ActivityIndicator color={Colors.primary} className="mt-6" />
            ) : (
              <Text className="mt-2 text-center text-sm text-muted">
                No friends yet — search above to find people to add.
              </Text>
            )
          }
          renderItem={({ item }) => (
            <PlayerCard
              profile={item.otherProfile}
              action={
                <IconButton
                  icon="ellipsis-horizontal"
                  color={Colors.muted}
                  isLoading={removeFriendship.isPending}
                  onPress={() => removeFriendship.mutate(item.id)}
                />
              }
            />
          )}
        />
      )}
    </View>
  );
}
