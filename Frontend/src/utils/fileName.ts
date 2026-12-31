const MAX_FILE_NAME_LENGTH = 255;
const INVALID_CHARS = /[\\/:*?"<>|]/g;

/** Bỏ ký tự điều khiển (0x00–0x1F, 0x7F) mà không dùng regex có control character. */
function stripControlChars(value: string): string {
  let result = '';

  for (const ch of value) {
    const code = ch.charCodeAt(0);
    if (code >= 0x20 && code !== 0x7f) result += ch;
  }

  return result;
}

/** Tên PDF mặc định khi người dùng không nhập. */
export function defaultPdfFileName(): string {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, '0');

  return `VanBan_chup_${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}.pdf`;
}

/**
 * Làm sạch tên PDF người dùng nhập:
 * - bỏ ký tự cấm/control
 * - gộp khoảng trắng, cắt đầu đuôi
 * - thay đuôi ảnh/pdf cũ bằng .pdf
 * - giới hạn 255 ký tự
 * Trả về chuỗi rỗng nếu không còn tên hợp lệ (caller dùng tên mặc định).
 */
export function sanitizePdfFileName(value: string): string {
  const base = stripControlChars(value)
    .replace(INVALID_CHARS, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\.(pdf|jpe?g|png)$/i, '')
    .replace(/[.\s]+$/, '')
    .slice(0, MAX_FILE_NAME_LENGTH - 4)
    .replace(/[.\s]+$/, '');

  return base ? `${base}.pdf` : '';
}
