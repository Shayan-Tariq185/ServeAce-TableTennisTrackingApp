export type Community = {
  id: string;
  name: string;
  invite_code: string;
  created_by: string | null;
  created_at: string;
};

export type CommunityWithMemberCount = Community & {
  member_count: number;
};
