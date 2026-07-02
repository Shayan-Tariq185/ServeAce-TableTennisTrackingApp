import type { Profile } from '@/types/profile';

export type FriendshipStatus = 'pending' | 'accepted' | 'rejected';

export type Friendship = {
  id: string;
  requester_id: string;
  recipient_id: string;
  status: FriendshipStatus;
  created_at: string;
};

/** A friendship row joined with the *other* person's profile (not the
 * current user) — this is what most friend-list UI actually wants to render. */
export type FriendshipWithProfile = Friendship & {
  otherProfile: Profile;
};

export type NotificationType =
  | 'friend_request'
  | 'friend_request_accepted'
  | 'achievement_unlocked';

export type AppNotification = {
  id: string;
  user_id: string;
  type: NotificationType;
  payload: Record<string, string>;
  read: boolean;
  created_at: string;
};
