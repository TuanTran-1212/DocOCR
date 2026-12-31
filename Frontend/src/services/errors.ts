// Lỗi API thống nhất: 400, 401, 403, 404, 409, 413, 415.
export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

export function isConflict(error: unknown): boolean {
  return isApiError(error) && error.status === 409;
}

export function errorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : 'Đã xảy ra lỗi không xác định.';
}
