import { ConfidenceBadge } from '@/components/domain/Badges';
import { useConfidenceThresholds } from '@/hooks/useConfidenceThresholds';
import type { ConfidenceLevel } from '@/types';
import { getConfidenceLevel } from '@/utils/confidence';

const BAR_CLASS: Record<ConfidenceLevel, string> = {
  high: 'bg-cf-high-fg',
  medium: 'bg-cf-mid-fg',
  low: 'bg-cf-low-fg',
};

const MESSAGE: Record<ConfidenceLevel, string> = {
  high: 'Kết quả có độ tin cậy cao.',
  medium: 'Độ tin cậy trung bình — nên kiểm tra lại.',
  low: 'Độ tin cậy thấp — cần kiểm tra thông tin.',
};

export function ConfidenceBar({
  value,
  label = 'Độ tin cậy kết quả',
  className = '',
}: {
  value: number;
  label?: string;
  className?: string;
}) {
  const thresholds = useConfidenceThresholds();
  // Backend có thể trả ngoài khoảng; kẹp 0..1 trước khi hiển thị.
  const safe = Math.min(1, Math.max(0, value));
  const pct = Math.round(safe * 100);
  const level = getConfidenceLevel(safe, thresholds);

  return (
    <div className={`rounded-ctl border-line bg-page/60 border px-3 py-3 ${className}`}>
      <div className="flex items-center justify-between gap-3">
        <span className="text-ink-muted text-[13px]">{label}</span>
        <ConfidenceBadge level={level} value={safe} />
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        className="bg-line/70 mt-3 h-1.5 overflow-hidden rounded-full"
      >
        <div
          className={`h-full rounded-full ${BAR_CLASS[level]}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <p className="text-ink-muted m-0 mt-2 text-[11px]">{MESSAGE[level]}</p>
    </div>
  );
}
