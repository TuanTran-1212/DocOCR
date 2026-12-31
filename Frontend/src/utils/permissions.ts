import type { DocumentItem, User } from '@/types';

export function canViewDocument(user: User, _document: DocumentItem): boolean {
  return user.role === 'Admin' || user.role === 'VanThu';
}

export function canModifyDocument(user: User, document: DocumentItem): boolean {
  return user.role === 'Admin' || document.uploadedById === user.id;
}
