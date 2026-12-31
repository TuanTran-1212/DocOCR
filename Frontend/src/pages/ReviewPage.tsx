import { useRef, useState, type KeyboardEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowRight,
  Loader2,
  PenLine,
  RefreshCw,
  RotateCcw,
  Trash2,
  XCircle,
} from 'lucide-react';
import { DataState } from '@/components/data/DataState';
import { StatusBadge } from '@/components/domain/Badges';
import { ConflictDialog } from '@/components/domain/ConflictDialog';
import { OcrTextView } from '@/components/domain/OcrTextView';
import { PreviewPane } from '@/components/domain/PreviewPane';
import {
  ReviewForm,
  type FormMode,
  type ReviewValues,
} from '@/components/domain/ReviewForm';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/Modal';
import { STATUS_LABEL } from '@/constants/labels';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { queryKeys } from '@/hooks/queryKeys';
import {
  useDocument,
  useDocumentMutations,
  useReviewQueue,
} from '@/hooks/useDocuments';
import type { UpdatePayload } from '@/services/documentService';
import { errorMessage, isConflict } from '@/services/errors';
import type { DocumentItem } from '@/types';
import { canModifyDocument } from '@/utils/permissions';

function toPayload(
  document: DocumentItem,
  values: ReviewValues,
): UpdatePayload {
  return {
    documentType: values.documentType,
    fields: Object.entries(values.fields).map(([key, value]) => ({
      key,
      value: value.trim(),
    })),
    rowVersion: document.rowVersion, // gửi kèm để backend phát hiện xung đột
  };
}

function getResultTabClass(isActive: boolean): string {
  const base = '-mb-px border-b-2 px-3 py-2 text-sm font-medium';

  if (isActive) {
    return `${base} border-primary text-primary`;
  }

  return `${base} border-transparent text-ink-muted hover:text-ink`;
}

export function ReviewPage() {
  const { id: idParam = '' } = useParams();
  // Route param là chuỗi; ID backend là số nguyên dương (bigint IDENTITY).
  const id = /^\d+$/.test(idParam) ? Number(idParam) : NaN;
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const docQuery = useDocument(id);
  const queue = useReviewQueue();
  const {
    update: updateMutation,
    confirm: confirmMutation,
    manual: manualMutation,
    reprocess: reprocessMutation,
    remove: removeMutation,
    restore: restoreMutation,
  } = useDocumentMutations();

  const [manual, setManual] = useState(false);
  const [conflict, setConflict] = useState(false);
  const [reloadCount, setReloadCount] = useState(0);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [resultTab, setResultTab] = useState<'extract' | 'ocr'>('extract');
  const extractTabRef = useRef<HTMLButtonElement>(null);
  const ocrTabRef = useRef<HTMLButtonElement>(null);

  const selectResultTab = (tab: 'extract' | 'ocr') => {
    setResultTab(tab);
    (tab === 'extract' ? extractTabRef : ocrTabRef).current?.focus();
  };

  const onResultTabKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      selectResultTab(resultTab === 'extract' ? 'ocr' : 'extract');
    } else if (event.key === 'Home') {
      event.preventDefault();
      selectResultTab('extract');
    } else if (event.key === 'End') {
      event.preventDefault();
      selectResultTab('ocr');
    }
  };

  const doc = docQuery.data;
  const isOwnerOrAdmin = !!doc && !!user && canModifyDocument(user, doc);
  const canEdit =
    !!doc && !!user && canModifyDocument(user, doc) && !doc.isDeleted;
  const canDelete = canEdit;

  // Xử lý hàng đợi rà soát
  const queueIds = queue.data?.map((document) => document.id) ?? [];
  const currentIndex = queueIds.indexOf(id);
  const isInQueue = currentIndex !== -1;
  const nextId = isInQueue
    ? currentIndex < queueIds.length - 1
      ? queueIds[currentIndex + 1]
      : queueIds.length > 1
        ? queueIds[0]
        : undefined
    : undefined;
  const previousId = isInQueue
    ? currentIndex > 0
      ? queueIds[currentIndex - 1]
      : queueIds.length > 1
        ? queueIds[queueIds.length - 1]
        : undefined
    : undefined;

  const isProcessing =
    doc?.status === 'Uploaded' ||
    doc?.status === 'Ocr' ||
    doc?.status === 'Classifying';
  const showReviewForm =
    doc?.status === 'Classified' ||
    doc?.status === 'Confirmed' ||
    (doc?.status === 'Failed' && manual && canEdit);

  const handleError = (error: unknown) => {
    if (isConflict(error)) {
      setConflict(true);
    } else {
      toast.error(errorMessage(error));
    }
  };

  const saveDraft = async (values: ReviewValues) => {
    if (!doc) return;

    try {
      await updateMutation.mutateAsync({
        id: doc.id,
        payload: toPayload(doc, values),
      });
      toast.success('Đã lưu.');
    } catch (error) {
      handleError(error);
    }
  };

  const confirm = async (values: ReviewValues) => {
    if (!doc) return;

    try {
      await confirmMutation.mutateAsync({
        id: doc.id,
        payload: toPayload(doc, values),
      });
      toast.success('Đã xác nhận văn bản.');

      if (isInQueue) {
        if (nextId) {
          navigate(`/review/${nextId}`);
        } else {
          await queryClient.invalidateQueries({ queryKey: queryKeys.queue });
          navigate('/review', { replace: true });
        }
      }
    } catch (error) {
      handleError(error);
    }
  };

  const submitManual = async (values: ReviewValues) => {
    if (!doc) return;

    try {
      await manualMutation.mutateAsync({
        id: doc.id,
        payload: toPayload(doc, values),
      });
      toast.success(
        'Đã lưu dữ liệu nhập tay. Văn bản chuyển sang chờ xác nhận.',
      );
      setManual(false);
    } catch (error) {
      handleError(error);
    }
  };

  const reprocess = async () => {
    if (!doc) return;

    try {
      await reprocessMutation.mutateAsync(doc.id);
      toast.info('Đã đưa văn bản vào hàng đợi OCR lại.');
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const doDelete = async () => {
    if (!doc) return;

    try {
      const result = await removeMutation.mutateAsync([doc.id]);

      if (result.denied.length) {
        toast.error('Bạn không có quyền xóa văn bản này.');
      } else {
        toast.success('Đã xóa văn bản.');
        // navigate('/documents');
      }
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setConfirmDelete(false);
    }
  };

  const doRestore = async () => {
    if (!doc) return;

    try {
      await restoreMutation.mutateAsync([doc.id]);
      toast.success('Đã khôi phục văn bản.');
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  // "Ở lại" giữ nội dung đang nhập, chỉ lấy rowVersion mới; "Tải lại" bỏ nội dung và remount form.
  const stay = async () => {
    setConflict(false);
    await queryClient.invalidateQueries({ queryKey: queryKeys.detail(id) });
  };

  const reload = async () => {
    setConflict(false);
    await queryClient.invalidateQueries({ queryKey: queryKeys.detail(id) });
    setReloadCount((count) => count + 1);
  };

  const busy =
    updateMutation.isPending ||
    confirmMutation.isPending ||
    manualMutation.isPending;

  return (
    <DataState
      isLoading={docQuery.isLoading}
      error={docQuery.error}
      isEmpty={!doc}
      onRetry={() => docQuery.refetch()}
      emptyTitle="Không tìm thấy văn bản"
    >
      {doc && (
        <>
          <div className="border-line mb-3 flex flex-wrap items-center gap-2 border-b pt-4 pb-3">
            <Link to="/documents">
              <Button
                variant="outline"
                size="sm"
                icon={<ArrowLeft size={14} />}
              >
                Kho văn bản
              </Button>
            </Link>
            <h1 className="m-0 ml-2 min-w-0 flex-1 truncate text-lg font-semibold">
              {doc.fileName}
            </h1>
            <StatusBadge status={doc.status} />
            <div className="flex w-full flex-wrap items-center gap-2 lg:ml-auto lg:w-auto">
              {isInQueue && previousId && (
                <Link to={`/review/${previousId}`}>
                  <Button
                    variant="outline"
                    size="sm"
                    icon={<ArrowLeft size={14} />}
                  >
                    Lùi lại
                  </Button>
                </Link>
              )}
              {isInQueue && (
                <span className="text-ink-muted text-[13px]">
                  {currentIndex + 1}/{queueIds.length} chờ rà soát
                </span>
              )}
              {isInQueue && nextId && (
                <Link to={`/review/${nextId}`}>
                  <Button
                    variant="outline"
                    size="sm"
                    icon={<ArrowRight size={14} />}
                  >
                    Tiếp theo
                  </Button>
                </Link>
              )}
              {canDelete && (
                <Button
                  variant="outline-danger"
                  size="sm"
                  icon={<Trash2 size={14} />}
                  onClick={() => setConfirmDelete(true)}
                >
                  Xóa
                </Button>
              )}
            </div>
          </div>

          {!isOwnerOrAdmin && (
            <div
              role="status"
              className="rounded-ctl mb-3 border border-red-300 bg-red-50 px-4 py-3 text-red-700"
            >
              Do {doc.uploadedByName} tải lên. Bạn chỉ có quyền xem.
            </div>
          )}

          {doc.isDeleted && (
            <div
              role="status"
              className="rounded-ctl mb-3 flex items-center justify-between gap-3 border border-red-300 bg-red-50 px-4 py-3 text-red-700"
            >
              <span>Văn bản này nằm trong mục “Đã xóa” nên chỉ xem được.</span>
              {isOwnerOrAdmin && (
                <Button
                  variant="outline"
                  size="sm"
                  icon={<RotateCcw size={14} />}
                  onClick={doRestore}
                  loading={restoreMutation.isPending}
                >
                  Khôi phục
                </Button>
              )}
            </div>
          )}
          {/* Kết quả xử lý: trích xuất và OCR thô */}
          <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,4fr)_7fr]">
            <Card className="p-4">
              <div
                className="border-line -mx-4 -mt-4 mb-4 flex border-b px-4"
                role="tablist"
                aria-label="Kết quả xử lý"
                onKeyDown={onResultTabKeyDown}
              >
                <button
                  ref={extractTabRef}
                  type="button"
                  role="tab"
                  id="result-tab-extract"
                  aria-selected={resultTab === 'extract'}
                  aria-controls="result-panel-extract"
                  tabIndex={resultTab === 'extract' ? 0 : -1}
                  className={getResultTabClass(resultTab === 'extract')}
                  onClick={() => setResultTab('extract')}
                >
                  Kết quả trích xuất
                </button>
                <button
                  ref={ocrTabRef}
                  type="button"
                  role="tab"
                  id="result-tab-ocr"
                  aria-selected={resultTab === 'ocr'}
                  aria-controls="result-panel-ocr"
                  tabIndex={resultTab === 'ocr' ? 0 : -1}
                  className={getResultTabClass(resultTab === 'ocr')}
                  onClick={() => setResultTab('ocr')}
                >
                  Kết quả OCR
                </button>
              </div>

              <div
                id="result-panel-extract"
                role="tabpanel"
                aria-labelledby="result-tab-extract"
                className={resultTab === 'extract' ? undefined : 'hidden'}
              >
                {isProcessing && (
                  <div
                    role="status"
                    className="flex flex-col items-center gap-3 py-12 text-center"
                  >
                    <Loader2
                      size={28}
                      className="text-st-processing-fg animate-spin"
                    />
                    <p className="m-0 text-base font-medium">
                      {STATUS_LABEL[doc.status]}…
                    </p>
                    <p className="text-ink-muted m-0 max-w-xs">
                      Hệ thống đang đọc chữ và phân loại. Trang tự cập nhật khi
                      xong, bạn không cần tải lại.
                    </p>
                  </div>
                )}

                {doc.status === 'Failed' && !(manual && canEdit) && (
                  <div
                    role="alert"
                    className="flex flex-col items-center gap-3 py-10 text-center"
                  >
                    <XCircle size={32} className="text-danger" />
                    <p className="m-0 text-base font-medium">
                      Không xử lý được văn bản này
                    </p>
                    <p className="rounded-ctl bg-st-failed-bg text-st-failed-fg m-0 max-w-sm px-3 py-2">
                      {doc.errorMessage ?? 'Lỗi OCR không xác định.'}
                    </p>
                    {canEdit && (
                      <div className="mt-1 flex gap-2">
                        <Button
                          icon={<RefreshCw size={16} />}
                          onClick={reprocess}
                          loading={reprocessMutation.isPending}
                        >
                          Chạy lại OCR
                        </Button>
                        <Button
                          variant="outline"
                          icon={<PenLine size={16} />}
                          onClick={() => setManual(true)}
                        >
                          Nhập tay
                        </Button>
                      </div>
                    )}
                  </div>
                )}

                {showReviewForm && (
                  <ReviewForm
                    key={`${doc.id}:${doc.status}:${manual}:${reloadCount}`}
                    doc={doc}
                    mode={(manual ? 'manual' : 'review') as FormMode}
                    canEdit={canEdit}
                    busy={busy}
                    onSaveDraft={saveDraft}
                    onConfirm={confirm}
                    onSubmitManual={submitManual}
                    onCancelManual={() => setManual(false)}
                  />
                )}
              </div>

              <div
                id="result-panel-ocr"
                role="tabpanel"
                aria-labelledby="result-tab-ocr"
                className={resultTab === 'ocr' ? undefined : 'hidden'}
              >
                <OcrTextView doc={doc} />
              </div>
            </Card>
            {/* Bản xem trước tài liệu */}
            <PreviewPane doc={doc} />
          </div>

          <ConflictDialog open={conflict} onStay={stay} onReload={reload} />
          <ConfirmDialog
            open={confirmDelete}
            danger
            title="Xóa văn bản này?"
            confirmLabel="Xóa"
            loading={removeMutation.isPending}
            onClose={() => setConfirmDelete(false)}
            onConfirm={doDelete}
            message={
              <>
                <p className="m-0">
                  Văn bản chuyển sang mục “Đã xóa” và có thể khôi phục.
                </p>
                {doc.status === 'Confirmed' && (
                  <p className="rounded-ctl border-st-pending-fg/30 bg-st-pending-bg text-st-pending-fg m-0 mt-3 border px-3 py-2">
                    Cảnh báo: văn bản này <strong>đã xác nhận</strong> (dữ liệu
                    chính thức).
                  </p>
                )}
              </>
            }
          />
        </>
      )}
    </DataState>
  );
}
