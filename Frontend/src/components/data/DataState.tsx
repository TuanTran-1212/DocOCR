import type { ReactNode } from 'react';
import { AlertCircle, Inbox, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';

// 3 state: Đang tải, Lỗi tải, Rỗng
interface DataStateProps {
  isLoading: boolean;
  error: unknown;
  isEmpty: boolean;
  onRetry?: () => void;
  emptyTitle?: string;
  emptyHint?: string;
  emptyAction?: ReactNode;
  children: ReactNode;
}

export function DataState({
  isLoading,
  error,
  isEmpty,
  onRetry,
  emptyTitle = 'Chưa có dữ liệu',
  emptyHint,
  emptyAction,
  children,
}: DataStateProps) {
  // Đang tải
  if (isLoading) {
    return (
      <div
        className="text-ink-muted flex flex-col items-center gap-2 py-16"
        role="status"
      >
        <Loader2 className="animate-spin" size={24} />
        <span>Đang tải…</span>
      </div>
    );
  }
  // Lỗi tải
  if (error) {
    return (
      <div className="flex flex-col items-center gap-3 py-16" role="alert">
        <AlertCircle size={28} className="text-danger" />
        <p className="m-0 font-medium">Không tải được dữ liệu</p>
        <p className="text-ink-muted m-0">
          {error instanceof Error ? error.message : 'Vui lòng thử lại.'}
        </p>
        {onRetry && (
          <Button variant="outline" onClick={onRetry}>
            Thử lại
          </Button>
        )}
      </div>
    );
  }
  // Rỗng
  if (isEmpty) {
    return (
      <div className="flex flex-col items-center gap-2 py-16 text-center">
        <Inbox size={28} className="text-ink-muted" />
        <p className="m-0 font-medium">{emptyTitle}</p>
        {emptyHint && <p className="text-ink-muted m-0">{emptyHint}</p>}
        {emptyAction}
      </div>
    );
  }
  return <>{children}</>;
}
