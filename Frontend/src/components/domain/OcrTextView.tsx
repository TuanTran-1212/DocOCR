import { useState } from 'react';
import { Copy, FileText, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { PROCESSING_STATUSES, STATUS_LABEL } from '@/constants/labels';
import { useToast } from '@/contexts/ToastContext';
import type { DocumentItem } from '@/types';

async function copyToClipboard(value: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(value);
    return;
  }

  // Fallback cho trình duyệt không có Clipboard API (thường là HTTP không phải localhost).
  const textarea = document.createElement('textarea');
  textarea.value = value;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();

  const copied = document.execCommand('copy');
  textarea.remove();

  if (!copied) {
    throw new Error('Clipboard không khả dụng.');
  }
}

/** Tab "Kết quả OCR": chỉ hiển thị text thô, không phân loại/chuẩn hóa. */
export function OcrTextView({ doc }: { doc: DocumentItem }) {
  const toast = useToast();
  const [copying, setCopying] = useState(false);
  const text = doc.ocrText ?? '';
  const isProcessing = PROCESSING_STATUSES.includes(doc.status);

  const copy = async () => {
    setCopying(true);

    try {
      await copyToClipboard(text);
      toast.success('Đã sao chép kết quả OCR.');
    } catch {
      toast.error('Không sao chép được. Hãy bôi đen và nhấn Ctrl+C.');
    } finally {
      setCopying(false);
    }
  };

  if (isProcessing) {
    return (
      <div
        role="status"
        className="flex flex-col items-center gap-3 py-12 text-center"
      >
        <Loader2 size={28} className="text-st-processing-fg animate-spin" />
        <p className="m-0 text-base font-medium">
          {STATUS_LABEL[doc.status]}…
        </p>
        <p className="text-ink-muted m-0 max-w-xs">
          Hệ thống đang đọc chữ. Kết quả thô sẽ hiện ở đây khi xong.
        </p>
      </div>
    );
  }

  if (!text) {
    return (
      <div className="flex flex-col items-center gap-2 py-12 text-center">
        <FileText size={28} className="text-ink-muted" />
        <p className="m-0 text-base font-medium">Chưa có kết quả OCR</p>
        <p className="text-ink-muted m-0 max-w-xs text-sm">
          {doc.status === 'Failed'
            ? 'Văn bản này không đọc được chữ nên không có dữ liệu thô.'
            : 'Văn bản chưa có dữ liệu OCR.'}
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-ink-muted m-0 text-[11px] leading-relaxed">
          Dữ liệu thô do OCR đọc được, chưa qua phân loại/chuẩn hóa.
        </p>
        <Button
          variant="outline"
          size="sm"
          icon={<Copy size={14} />}
          onClick={copy}
          loading={copying}
        >
          Sao chép
        </Button>
      </div>

      <pre className="border-line bg-page rounded-ctl m-0 max-h-[70vh] overflow-auto border p-4 text-[13px] leading-relaxed break-words whitespace-pre-wrap">
        {text}
      </pre>

      <p className="text-ink-muted m-0 text-right text-[11px]">
        {text.length.toLocaleString('vi-VN')} ký tự
      </p>
    </div>
  );
}
