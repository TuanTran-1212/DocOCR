/**
 * HTTP client dùng chung cho backend thật.
 * Khi nối backend, chỉ cần thay thân hàm service bằng `http.get/post/...` và giữ nguyên tên hàm + kiểu trả về.
 * Quy ước:
 * - Token lấy từ `token.ts` (localStorage) và gắn vào header `Authorization`.
 * - Mọi lỗi được chuẩn hóa thành `ApiError(status, message)` để tầng trên dùng
 *   `isConflict`/`errorMessage` thống nhất.
 * - Riêng `401` ở endpoint đăng nhập thì không chuyển trang, để form hiện lỗi.
 */
import axios, { type AxiosError } from 'axios';
import { ApiError } from './errors';
import { readToken, writeToken } from './token';

const LOGIN_PATH = '/login';

export const http = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? '/api',
  timeout: 30_000,
});

http.interceptors.request.use((config) => {
  const token = readToken();

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

function isLoginRequest(url?: string): boolean {
  return !!url && url.includes('/auth/login');
}

http.interceptors.response.use(
  (response) => response,
  (error: AxiosError<{ message?: string }>) => {
    const status = error.response?.status ?? 0;
    const message =
      error.response?.data?.message ??
      (status === 0
        ? 'Không kết nối được server. Kiểm tra kết nối mạng.'
        : error.message || 'Đã xảy ra lỗi không xác định.');

    // Hết phiên: xóa token và đưa về trang đăng nhập (trừ request đăng nhập).
    if (status === 401 && !isLoginRequest(error.config?.url)) {
      writeToken(null);

      if (
        typeof window !== 'undefined' &&
        window.location.pathname !== LOGIN_PATH
      ) {
        window.location.assign(LOGIN_PATH);
      }
    }

    return Promise.reject(new ApiError(status, message));
  },
);

export default http;
