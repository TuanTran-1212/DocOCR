import type { User } from '@/types';
import { ApiError } from './errors';
import { db } from './mockDb';
import { readToken } from './token';
import { toPublicUser } from './userMapper';

// Xử lý giới hạn phiên đăng nhập: nếu hết hạn, yêu cầu đăng nhập lại. Nếu không, khôi phục actor từ token
export { TOKEN_KEY, readToken, writeToken } from './token';

export const SESSION_POLICY = {
  enforceExpiry: !import.meta.env.DEV,
  expiredMessage: 'Phiên đăng nhập đã hết hạn.',
} as const;

function restoreActorFromToken(): User | null {
  const token = readToken();

  if (!token) {
    return null;
  }

  const user = db.users.find(
    (account) => String(account.id) === token && !account.isLocked,
  );

  if (!user) {
    return null;
  }

  const actor = toPublicUser(user);
  db.actor = actor;
  return actor;
}

export function requireActor(): User {
  if (db.actor) return db.actor;
  if (!SESSION_POLICY.enforceExpiry) {
    const actor = restoreActorFromToken();
    if (actor) return actor;
  }
  throw new ApiError(401, SESSION_POLICY.expiredMessage);
}

export function requireAdmin(): User {
  const actor = requireActor();
  if (actor.role !== 'Admin') {
    throw new ApiError(403, 'Bạn không có quyền thực hiện thao tác này.');
  }
  return actor;
}
