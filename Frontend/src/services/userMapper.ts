import type { User } from '@/types';

export type StoredUser = User & { password?: string };
// chuyển đổi từ StoredUser sang User, loại bỏ thông tin nhạy cảm như mật khẩu
export function toPublicUser(user: StoredUser): User {
  const { id, email, username, fullName, role, isLocked } = user;
  return { id, email, username, fullName, role, isLocked };
}
