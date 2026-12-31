import type { User } from '@/types';
import { ApiError } from './errors';
import { db, delay } from './mockDb';
import { toPublicUser } from './userMapper';

export interface LoginResult {
  token: string;
  user: User;
}

// Mock: token = id người dùng. Backend: JWT có hạn
export async function login(
  identifier: string,
  password: string,
): Promise<LoginResult> {
  await delay();

  const identifierValue = identifier.trim();
  const user = db.users.find(
    (account) =>
      account.username === identifierValue ||
      account.email.toLowerCase() === identifierValue.toLowerCase(),
  );

  if (!user || user.password !== password) {
    throw new ApiError(401, 'Sai tên đăng nhập/email hoặc mật khẩu.');
  }

  if (user.isLocked) {
    throw new ApiError(
      403,
      'Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên.',
    );
  }

  db.actor = toPublicUser(user);
  return { token: String(user.id), user: toPublicUser(user) };
}

// Khôi phục phiên khi tải lại trang
export async function restoreSession(token: string): Promise<User | null> {
  await delay(100);

  const user = db.users.find((account) => String(account.id) === token);

  if (!user || user.isLocked) {
    return null;
  }

  db.actor = toPublicUser(user);
  return toPublicUser(user);
}

export function logout(): void {
  db.actor = null;
}
