export const UserAvatarEndPoints = {
  MY_AVATAR: `/user-avatar/me`,
  USER_AVATAR: (userId: number) => `/user-avatar/${userId}`,
};
