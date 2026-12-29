import type { AuthServices } from '@/auth/http';

export const removeAccount = async (
  { users, games, reports, links, sessions }: AuthServices,
  userId: string,
) => {
  await games.forgetPlayer(userId);
  await reports.removeOf(userId);
  await users.remove(userId);
  await Promise.all([links.revoke('email', userId), links.revoke('password', userId)]);
  await sessions.removeAll(userId);
};
