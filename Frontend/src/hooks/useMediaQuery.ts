import { useCallback, useSyncExternalStore } from 'react';

// dùng để lấy trạng thái hiện tại của media query. Nếu media query khớp với kích thước màn hình hiện tại, trả về true, ngược lại trả về false.
// dùng để xử lý biểu đồ media query trong React, giúp component có thể phản ứng với sự thay đổi của kích thước màn hình.
function getSnapshot(query: string): boolean {
  if (typeof window === 'undefined') return false;

  return window.matchMedia(query).matches;
}
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onStoreChange: () => void) => {
      if (typeof window === 'undefined') return () => {};

      const mediaQuery = window.matchMedia(query);
      mediaQuery.addEventListener('change', onStoreChange);

      return () => mediaQuery.removeEventListener('change', onStoreChange);
    },
    [query],
  );

  return useSyncExternalStore(
    subscribe,
    () => getSnapshot(query),
    () => false,
  );
}
