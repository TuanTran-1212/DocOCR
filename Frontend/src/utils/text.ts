// Xử lí chữ tiếng Việt: bỏ dấu, chuẩn hóa chữ hoa chữ thường, khoảng trắng
export function removeAccents(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D');
}

export function normalizeForSearch(input: string): string {
  return removeAccents(input).toLowerCase().trim();
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
