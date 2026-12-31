import { CONFIDENCE_LABEL, STATUS_LABEL, TYPE_LABEL } from '@/constants/labels';
import type { ConfidenceLevel, DocumentStatus, DocumentType } from '@/types';
import { formatPercent } from '@/utils/confidence';

const pill =
  'inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium';
const STATUS_CLASS: Record<DocumentStatus, string> = {
  Uploaded: 'bg-st-uploaded-bg text-st-uploaded-fg',
  Ocr: 'bg-st-processing-bg text-st-processing-fg',
  Classifying: 'bg-st-processing-bg text-st-processing-fg',
  Classified: 'bg-st-pending-bg text-st-pending-fg',
  Confirmed: 'bg-st-confirmed-bg text-st-confirmed-fg',
  Failed: 'bg-st-failed-bg text-st-failed-fg',
};

const CONFIDENCE_CLASS: Record<ConfidenceLevel, string> = {
  high: 'bg-cf-high-bg text-cf-high-fg',
  medium: 'bg-cf-mid-bg text-cf-mid-fg',
  low: 'bg-cf-low-bg text-cf-low-fg',
};

export function StatusBadge({ status }: { status: DocumentStatus }) {
  return (
    <span className={`${pill} ${STATUS_CLASS[status]}`}>
      {STATUS_LABEL[status]}
    </span>
  );
}

export function ConfidenceBadge({
  level,
  value,
}: {
  level: ConfidenceLevel; // chỉnh sửa thuộc tính level tại CONFIDENCE_CLASS thông qua enum ConfidenceLevel trong file constants của index.ts
  value: number;
}) {
  // Không chỉ dựa vào màu: luôn kèm chữ và phần trăm
  return (
    <span className={`${pill} ${CONFIDENCE_CLASS[level]}`}>
      {CONFIDENCE_LABEL[level]} · {formatPercent(value)}
    </span>
  );
}

export function TypeBadge({ type }: { type: DocumentType }) {
  return (
    <span className={`${pill} bg-primary-soft text-primary`}>
      {TYPE_LABEL[type]}
    </span>
  );
}
