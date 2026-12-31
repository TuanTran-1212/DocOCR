import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Camera,
  CheckCircle2,
  FileCheck2,
  FileSearch,
  Loader2,
  ShieldCheck,
  Upload,
  type LucideIcon,
} from 'lucide-react';
import { FileDropzone } from '@/components/domain/FileDropzone';
import { PhotoCaptureDialog } from '@/components/domain/PhotoCaptureDialog';
import { Button } from '@/components/ui/Button';
import { Card, PageHeader } from '@/components/ui/Card';
import { PROCESSING_STATUSES } from '@/constants/labels';
import { useToast } from '@/contexts/ToastContext';
import { useDocumentMutations, useUploadedBatch } from '@/hooks/useDocuments';
import { errorMessage } from '@/services/errors';
import type { UploadRejection } from '@/services/documentService';

type StepState = 'done' | 'active' | 'pending' | 'error';

const STEP_ICON: Record<StepState, string> = {
  done: 'bg-st-confirmed-bg text-st-confirmed-fg',
  active: 'bg-st-processing-bg text-st-processing-fg',
  pending: 'bg-line/60 text-ink-muted',
  error: 'bg-st-failed-bg text-st-failed-fg',
};

function getCurrentStep(
  hasUploadedFiles: boolean,
  documentCount: number,
  processingCount: number,
  failedCount: number,
  readyCount: number,
): number {
  if (documentCount === 0) {
    return hasUploadedFiles ? 2 : 1;
  }

  if (processingCount > 0) {
    return 2;
  }

  if (failedCount > 0 && readyCount === 0) {
    return 2;
  }

  return 3;
}

function getOcrStepState(
  processingCount: number,
  isLoading: boolean,
  failedCount: number,
  documentCount: number,
): StepState {
  if (processingCount > 0 || isLoading) {
    return 'active';
  }

  if (failedCount > 0) {
    return 'error';
  }

  return documentCount > 0 ? 'done' : 'pending';
}

function getReviewStepState(
  readyCount: number,
  documentCount: number,
  confirmedCount: number,
): StepState {
  if (readyCount > 0) {
    return 'active';
  }

  if (documentCount > 0 && confirmedCount === documentCount) {
    return 'done';
  }

  return 'pending';
}

function getOcrMeta(
  processingCount: number,
  failedCount: number,
  documentCount: number,
): string | undefined {
  if (processingCount > 0) {
    const failureText = failedCount > 0 ? ` · ${failedCount} lỗi` : '';
    return `${processingCount} tệp đang xử lý${failureText}`;
  }

  if (failedCount > 0) {
    return `${failedCount} tệp xử lý lỗi`;
  }

  return documentCount > 0 ? 'Hoàn tất' : undefined;
}

function getReviewMeta(
  readyCount: number,
  confirmedCount: number,
): string | undefined {
  if (readyCount > 0) {
    return `${readyCount} tệp chờ rà soát`;
  }

  return confirmedCount > 0 ? `${confirmedCount} tệp đã xác nhận` : undefined;
}

function Step({
  icon: Icon,
  state,
  title,
  desc,
  meta,
  spin,
  last,
}: {
  icon: LucideIcon;
  state: StepState;
  title: string;
  desc: string;
  meta?: string;
  spin?: boolean;
  last?: boolean;
}) {
  const busy = state === 'active' && spin;
  let Glyph = Icon;

  if (state === 'done') {
    Glyph = CheckCircle2;
  } else if (state === 'error') {
    Glyph = AlertCircle;
  } else if (busy) {
    Glyph = Loader2;
  }

  return (
    <li className="relative flex gap-3 pb-5 last:pb-0">
      {!last && (
        <span
          aria-hidden
          className="bg-line absolute top-10 bottom-0 left-4 w-px"
        />
      )}
      <span
        className={`relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full ${STEP_ICON[state]}`}
      >
        <Glyph size={16} className={busy ? 'animate-spin' : undefined} />
      </span>
      <div className="min-w-0 pt-0.5">
        <b
          className={`block text-[13px] ${state === 'error' ? 'text-st-failed-fg' : 'text-ink'}`}
        >
          {title}
        </b>
        <small className="text-ink-muted block text-[12px] leading-relaxed">
          {desc}
        </small>
        {meta && (
          <small className="text-ink-muted mt-1 block text-[11px] font-medium">
            {meta}
          </small>
        )}
      </div>
    </li>
  );
}

/** Tải lên một hoặc nhiều tệp; theo dõi tiến trình 3 bước của lô vừa tải (đã bỏ bảng "Tệp gần đây" — Kho văn bản hiển thị đầy đủ). */
export function UploadPage() {
  const toast = useToast();
  const { upload } = useDocumentMutations();
  const [batchIds, setBatchIds] = useState<number[]>([]);
  const [rejected, setRejected] = useState<UploadRejection[]>([]);
  const [photoOpen, setPhotoOpen] = useState(false);

  const batch = useUploadedBatch(batchIds);
  const docs = batch.data ?? [];

  const processing = docs.filter((document) =>
    PROCESSING_STATUSES.includes(document.status),
  );
  const ready = docs.filter((document) => document.status === 'Classified');
  const failed = docs.filter((document) => document.status === 'Failed');
  const confirmed = docs.filter((document) => document.status === 'Confirmed');
  const readyDocument = ready[0];
  const failedDocument = failed[0];

  const step = getCurrentStep(
    batchIds.length > 0,
    docs.length,
    processing.length,
    failed.length,
    ready.length,
  );
  const step1: StepState = batchIds.length > 0 ? 'done' : 'active';
  const step2 = getOcrStepState(
    processing.length,
    batch.isLoading,
    failed.length,
    docs.length,
  );
  const step3 = getReviewStepState(ready.length, docs.length, confirmed.length);
  const ocrMeta = getOcrMeta(processing.length, failed.length, docs.length);
  const reviewMeta = getReviewMeta(ready.length, confirmed.length);

  const handleFiles = async (files: File[]) => {
    try {
      const result = await upload.mutateAsync(files);
      setRejected(result.rejected);

      if (result.created.length) {
        setBatchIds((previousIds) => [
          ...new Set([
            ...previousIds,
            ...result.created.map((document) => document.id),
          ]),
        ]);
        toast.success(
          `Đã tải lên ${result.created.length} tệp. Hệ thống đang xử lý.`,
        );
      }

      if (result.rejected.length) {
        toast.error(`${result.rejected.length} tệp bị từ chối.`);
      }
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  return (
    <>
      <PageHeader
        topTitle="Tiếp nhận tài liệu"
        title="Tải văn bản lên"
        subtitle="Tải tài liệu lên để hệ thống nhận dạng OCR và đề xuất phân loại tự động."
      />
      <div className="grid items-start gap-4.5 lg:grid-cols-[minmax(0,1.6fr)_minmax(260px,0.8fr)]">
        <Card className="p-5">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="m-0 text-base font-semibold">Tải lên tài liệu</h2>
              <p className="text-ink-muted m-0 mt-1 text-[13px]">
                Chọn tệp từ máy tính hoặc kéo thả vào khu vực bên dưới.
              </p>
            </div>
            <span className="border-primary/30 bg-primary-soft text-primary rounded-full border px-3 py-1 text-[12px] font-medium">
              Bước {step}/3
            </span>
          </div>

          <FileDropzone onFiles={handleFiles} disabled={upload.isPending} />
          {upload.isPending && (
            <p role="status" className="text-ink-muted mt-2 text-[13px]">
              Đang tải tệp lên…
            </p>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              icon={<Camera size={16} />}
              onClick={() => setPhotoOpen(true)}
              disabled={upload.isPending}
            >
              Chụp / chọn ảnh
            </Button>
            <span className="text-ink-muted text-[12px]">
              Nhiều ảnh sẽ được gộp thành một tệp PDF.
            </span>
          </div>

          {rejected.length > 0 && (
            <div
              role="alert"
              className="border-danger/30 bg-danger-soft rounded-ctl mt-4 border px-4 py-3"
            >
              <p className="text-danger m-0 flex items-center gap-2 font-medium">
                <AlertTriangle size={16} /> Các tệp sau không được nhận:
              </p>
              <ul className="m-0 mt-1 list-disc pl-6 text-sm">
                {rejected.map((rejection, index) => (
                  <li key={`${rejection.fileName}-${index}`}>
                    <strong>{rejection.fileName}</strong>: {rejection.reason}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="border-line mt-5 grid gap-3 border-t pt-4 sm:grid-cols-2">
            <div className="flex gap-2">
              <ShieldCheck size={18} className="text-primary mt-0.5 shrink-0" />
              <div>
                <b className="text-ink block text-[12px]">Bảo mật dữ liệu</b>
                <small className="text-ink-muted block text-[11px] leading-relaxed">
                  Tài liệu được xử lý trong môi trường nội bộ.
                </small>
              </div>
            </div>
            <div className="flex gap-2">
              <FileSearch size={18} className="text-primary mt-0.5 shrink-0" />
              <div>
                <b className="text-ink block text-[12px]">OCR tự động</b>
                <small className="text-ink-muted block text-[11px] leading-relaxed">
                  Trích xuất nội dung để hỗ trợ phân loại.
                </small>
              </div>
            </div>
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="m-0 text-base font-semibold">Quy trình xử lý</h2>
          <p className="text-ink-muted m-0 mt-1 text-[13px]">
            Tài liệu sẽ đi qua 3 bước.
          </p>

          <ol className="m-0 mt-4 list-none p-0">
            <Step
              icon={Upload}
              state={step1}
              title="1. Tải tài liệu"
              desc="Tiếp nhận file và kiểm tra định dạng"
              meta={
                docs.length > 0 ? `${docs.length} tệp đã tải lên` : undefined
              }
            />
            <Step
              icon={FileSearch}
              state={step2}
              title="2. OCR & phân loại"
              desc="Nhận dạng văn bản và gợi ý nhãn"
              spin={processing.length > 0}
              meta={ocrMeta}
            />
            <Step
              icon={FileCheck2}
              state={step3}
              title="3. Rà soát kết quả"
              desc="Kiểm tra và xác nhận thông tin"
              last
              meta={reviewMeta}
            />
          </ol>

          <div className="border-st-pending-fg/30 bg-st-pending-bg text-st-pending-fg rounded-ctl mt-4 flex gap-2 border px-3 py-2.5 text-[12px] leading-relaxed">
            <AlertCircle size={17} className="mt-0.5 shrink-0" />
            <span>
              Văn bản có độ tin cậy thấp sẽ được yêu cầu rà soát thủ công trước
              khi lưu chính thức.
            </span>
          </div>

          <div className="mt-4 flex flex-col gap-2">
            {readyDocument && (
              <Link to={`/review/${readyDocument.id}`} className="no-underline">
                <Button className="w-full" icon={<ArrowRight size={16} />}>
                  Rà soát ngay
                </Button>
              </Link>
            )}
            {!ready.length && processing.length > 0 && (
              <Button className="w-full" loading>
                Đang xử lý…
              </Button>
            )}
            {!ready.length && !processing.length && failedDocument && (
              <Link to={`/review/${failedDocument.id}`} className="no-underline">
                <Button
                  variant="outline-danger"
                  className="w-full"
                  icon={<AlertTriangle size={16} />}
                >
                  Xử lý lỗi
                </Button>
              </Link>
            )}
            <Link to="/documents" className="no-underline">
              <Button
                variant="outline"
                className="w-full"
                icon={<ArrowLeft size={16} />}
              >
                Về Kho văn bản
              </Button>
            </Link>
            {ready.length > 1 && (
              <p className="text-ink-muted m-0 text-center text-[11px]">
                Còn {ready.length - 1} tệp chờ rà soát.
              </p>
            )}
          </div>
        </Card>
      </div>

      <PhotoCaptureDialog
        key={photoOpen ? 'photo-open' : 'photo-closed'}
        open={photoOpen}
        busy={upload.isPending}
        onClose={() => setPhotoOpen(false)}
        onSubmit={(file) => {
          setPhotoOpen(false);
          void handleFiles([file]);
        }}
      />
    </>
  );
}
