import { Navigate, Link } from 'react-router-dom';
import { ArrowLeft, UploadCloud } from 'lucide-react';
import { DataState } from '@/components/data/DataState';
import { Button } from '@/components/ui/Button';
import { Card, PageHeader } from '@/components/ui/Card';
import { useReviewQueue } from '@/hooks/useDocuments';

export function ReviewQueuePage() {
  const queue = useReviewQueue();
  const firstPendingDocument = queue.data?.[0];

  if (firstPendingDocument) {
    return <Navigate to={`/review/${firstPendingDocument.id}`} replace />;
  }

  return (
    <>
      <PageHeader
        topTitle="Rà soát tài liệu"
        title="Chờ rà soát"
        subtitle="Các văn bản đã phân loại cần kiểm tra và xác nhận."
      />

      <Card className="p-4">
        <DataState
          isLoading={queue.isLoading}
          error={queue.error}
          isEmpty
          onRetry={() => queue.refetch()}
          emptyTitle="Đã xử lý hết tài liệu"
          emptyHint="Tất cả văn bản đã được rà soát và xác nhận."
          emptyAction={
            <div className="mt-2 flex flex-wrap justify-center gap-2">
              <Link to="/documents">
                <Button variant="outline" icon={<ArrowLeft size={16} />}>
                  Về kho văn bản
                </Button>
              </Link>
              <Link to="/upload">
                <Button icon={<UploadCloud size={16} />}>
                  Tải văn bản lên
                </Button>
              </Link>
            </div>
          }
        >
          {null}
        </DataState>
      </Card>
    </>
  );
}
