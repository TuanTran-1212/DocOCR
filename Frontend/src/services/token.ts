/**
 * Lưu/đọc token phiên trong localStorage.
 * Tách riêng khỏi `session.ts` để lớp HTTP không phụ thuộc vào mock DB.
 */
export const TOKEN_KEY = 'vts_token';
export function readToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function writeToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    return;
  }
}
