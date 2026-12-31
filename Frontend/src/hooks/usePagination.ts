import { useCallback, useEffect, useState } from 'react';

export interface PaginationControls {
  page: number;
  pageSize: number;
  setPage: (page: number) => void;
  setPageSize: (pageSize: number) => void;
}

/** Quản lý trạng thái phân trang dùng lại cho các trang danh sách.
 * - Giữ `page`/`pageSize` trong state cục bộ.
 * - Khi `resetOn` thay đổi (ví dụ bộ lọc) -> về trang 1 và thông báo qua `onPageChange`
 *   để component cấp lại query và lấy lại dữ liệu trang 1.
 * - Không cần `total` (component truyền `total` trực tiếp cho `<Pagination>`), tránh vòng
 *   phụ thuộc giữa hook này và `useQuery`.
 */
export function usePagination({
  pageSize = 10,
  resetOn = [],
  onPageChange,
}: {
  pageSize?: number;
  resetOn?: unknown[];
  onPageChange?: (page: number) => void;
}): PaginationControls {
  const [page, setPageState] = useState(1);
  const [pageSizeState, setPageSizeState] = useState(pageSize);

  // Bộ lọc/tham số thay đổi -> về trang 1.
  useEffect(() => {
    setPageState(1);
    onPageChange?.(1);
  }, resetOn);

  const setPage = useCallback(
    (nextPage: number) => {
      const next = Math.max(1, nextPage);
      setPageState(next);
      onPageChange?.(next);
    },
    [onPageChange],
  );

  return {
    page,
    pageSize: pageSizeState,
    setPage,
    setPageSize: setPageSizeState,
  };
}
