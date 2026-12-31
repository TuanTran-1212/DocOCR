import { useState } from 'react';
import { Link } from 'react-router-dom';
import { RotateCcw, Save } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { CONFIDENCE_LABEL } from '@/constants/labels';
import { useToast } from '@/contexts/ToastContext';
import {
  useThresholdMutations,
  useThresholdPreview,
  useThresholdSettings,
} from '@/hooks/useAdmin';
import { useDebounce } from '@/hooks/useDebounce';
import { errorMessage } from '@/services/errors';
import type { ConfidencePreview, ConfidenceThresholds } from '@/types';
import {
  CONFIDENCE_PRESETS,
  DEFAULT_CONFIDENCE_THRESHOLDS,
  formatPercent,
  isValidThresholds,
  sameThresholds,
} from '@/utils/confidence';

const LEVEL_META = [
  { key: 'low', dotClass: 'bg-cf-low-fg' },
  { key: 'medium', dotClass: 'bg-cf-mid-fg' },
  { key: 'high', dotClass: 'bg-cf-high-fg' },
] as const;

function toPercent(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(100, Math.max(0, Math.round(value * 100)));
}

function clampPercent(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(100, Math.max(0, Math.round(value)));
}

function validationMessage(thresholds: ConfidenceThresholds): string | null {
  if (thresholds.classifyMedium <= 0) {
    return 'Ngưỡng Trung bình phải lớn hơn 0%.';
  }
  if (thresholds.classifyHigh > 1) {
    return 'Ngưỡng Cao không được vượt quá 100%.';
  }
  if (thresholds.classifyMedium >= thresholds.classifyHigh) {
    return 'Ngưỡng Trung bình phải nhỏ hơn ngưỡng Cao.';
  }
  return null;
}

function deltaText(
  preview: ConfidencePreview,
  baseline: ConfidencePreview,
): string {
  const parts = LEVEL_META.flatMap(({ key }) => {
    const difference = preview[key] - baseline[key];
    if (difference === 0) return [];
    return [
      `${difference > 0 ? '+' : ''}${difference} mức ${CONFIDENCE_LABEL[key]}`,
    ];
  });

  return parts.length > 0
    ? `So với ngưỡng đang lưu: ${parts.join(', ')}.`
    : 'Phân bố không đổi so với ngưỡng đang lưu.';
}

export function ConfidenceThresholdCard() {
  const toast = useToast();
  const savedQuery = useThresholdSettings();
  const { save } = useThresholdMutations();
  const saved = savedQuery.data;
  const savedKey = saved ? `${saved.classifyMedium}:${saved.classifyHigh}` : '';
  // Demo tự refresh khi có dữ liệu mới, nhưng không reset draft nếu draft đang chỉnh sửa
  const [draftState, setDraftState] = useState<{
    savedKey: string;
    value: ConfidenceThresholds;
  } | null>(null);

  if (saved && draftState?.savedKey !== savedKey) {
    setDraftState({ savedKey, value: { ...saved } });
  }

  const current = saved
    ? draftState?.savedKey === savedKey
      ? draftState.value
      : saved
    : undefined;
  const setDraft = (next: ConfidenceThresholds) => {
    if (!saved) return;
    setDraftState({ savedKey, value: next });
  };

  const debounced = useDebounce(current, 250);
  const valid = current ? isValidThresholds(current) : false;
  const changed = current && saved ? !sameThresholds(current, saved) : false;

  const previewDraft = useThresholdPreview(
    debounced ?? DEFAULT_CONFIDENCE_THRESHOLDS,
    !!debounced && isValidThresholds(debounced),
  );
  const previewSaved = useThresholdPreview(
    saved ?? DEFAULT_CONFIDENCE_THRESHOLDS,
    !!saved,
  );

  const activePreset = current
    ? CONFIDENCE_PRESETS.find((preset) =>
        sameThresholds(current, preset.thresholds),
      )
    : undefined;
  const invalidReason = current ? validationMessage(current) : null;
  const preview = valid ? previewDraft.data : undefined;
  const baseline = previewSaved.data;

  const updateThreshold = (
    key: keyof ConfidenceThresholds,
    percent: number,
  ) => {
    if (!current) return;
    setDraft({ ...current, [key]: clampPercent(percent) / 100 });
  };

  const handleSave = async () => {
    if (!current || !valid || !changed) return;

    try {
      await save.mutateAsync(current);
      toast.success('Đã lưu ngưỡng độ tin cậy.');
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const mediumPct = current ? toPercent(current.classifyMedium) : 60;
  const highPct = current ? toPercent(current.classifyHigh) : 85;
  const isDefault = !!current && sameThresholds(current, DEFAULT_CONFIDENCE_THRESHOLDS);

  return (
    <Card className="p-4">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <h2 className="m-0 text-base font-semibold">
            Ngưỡng độ tin cậy phân loại
          </h2>
          <p className="text-ink-muted m-0 mt-1 text-xs">
            Điều chỉnh cách xếp mức tự động phân loại
          </p>
        </div>
        <Link
          to="/admin/stats"
          className="text-primary shrink-0 text-xs no-underline hover:underline"
        >
          Xem thống kê
        </Link>
      </div>

      {!saved || !current ? (
        <div className="text-ink-muted text-xs">
          {savedQuery.isLoading ? (
            'Đang tải ngưỡng…'
          ) : (
            <span className="flex flex-wrap items-center gap-2">
              Không tải được ngưỡng hiện tại.
              <Button
                variant="ghost"
                size="sm"
                loading={savedQuery.isFetching}
                onClick={() => savedQuery.refetch()}
              >
                Thử lại
              </Button>
            </span>
          )}
        </div>
      ) : (
        <>
          <div
            role="group"
            aria-label="Chọn preset ngưỡng"
            className="mt-2 grid gap-2 sm:grid-cols-3"
          >
            {CONFIDENCE_PRESETS.map((preset) => {
              const active =
                activePreset !== undefined && activePreset.id === preset.id;

              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setDraft({ ...preset.thresholds })}
                  className={`rounded-ctl border px-3 py-2 text-left transition-colors ${
                    active
                      ? 'border-primary bg-primary-soft/50 text-primary'
                      : 'border-line bg-surface hover:border-primary/50 hover:bg-page'
                  }`}
                >
                  <span className="block text-[12px] font-semibold">
                    {preset.label}
                  </span>
                  <span className="text-ink-muted mt-0.5 block text-[11px] tabular-nums">
                    Trung bình {formatPercent(preset.thresholds.classifyMedium)}
                    {' - '}
                    Cao {formatPercent(preset.thresholds.classifyHigh)}
                  </span>
                </button>
              );
            })}
          </div>

          {activePreset && (
            <p className="text-ink-muted m-0 mt-2 text-[11px]">
              {activePreset.description}
            </p>
          )}
          <div className="mt-3 grid gap-x-5 gap-y-2 sm:grid-cols-2">
            <div className="min-w-0">
              <div className="flex items-center justify-between gap-2 text-xs">
                <label
                  htmlFor="threshold-medium"
                  className="text-ink flex items-center gap-1.5 font-medium"
                >
                  <span className="bg-cf-mid-fg size-2 rounded-full" />
                  Trung bình (từ)
                </label>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min={1}
                    max={100}
                    step={1}
                    value={mediumPct}
                    onChange={(event) =>
                      updateThreshold(
                        'classifyMedium',
                        Number(event.target.value),
                      )
                    }
                    aria-label="Ngưỡng Trung bình (%)"
                    className="border-line bg-surface text-ink rounded-ctl h-7 w-14 border px-2 text-right text-xs tabular-nums"
                  />
                  <span className="text-ink-muted">%</span>
                </div>
              </div>
              <input
                id="threshold-medium"
                type="range"
                min={1}
                max={Math.max(1, Math.min(99, highPct - 1))}
                step={1}
                value={Math.min(mediumPct, Math.max(1, highPct - 1))}
                onChange={(event) =>
                  updateThreshold('classifyMedium', Number(event.target.value))
                }
                className="accent-primary mt-1 w-full cursor-pointer"
              />
            </div>

            <div className="min-w-0">
              <div className="flex items-center justify-between gap-2 text-xs">
                <label
                  htmlFor="threshold-high"
                  className="text-ink flex items-center gap-1.5 font-medium"
                >
                  <span className="bg-cf-high-fg size-2 rounded-full" />
                  Cao (từ)
                </label>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min={1}
                    max={100}
                    step={1}
                    value={highPct}
                    onChange={(event) =>
                      updateThreshold(
                        'classifyHigh',
                        Number(event.target.value),
                      )
                    }
                    aria-label="Ngưỡng Cao (%)"
                    className="border-line bg-surface text-ink rounded-ctl h-7 w-14 border px-2 text-right text-xs tabular-nums"
                  />
                  <span className="text-ink-muted">%</span>
                </div>
              </div>
              <input
                id="threshold-high"
                type="range"
                min={Math.max(1, Math.min(100, mediumPct + 1))}
                max={100}
                step={1}
                value={Math.max(highPct, Math.min(100, mediumPct + 1))}
                onChange={(event) =>
                  updateThreshold('classifyHigh', Number(event.target.value))
                }
                className="accent-primary mt-1 w-full cursor-pointer"
              />
            </div>
          </div>
          {invalidReason && (
            <p role="alert" className="text-danger m-0 mt-2 text-xs">
              {invalidReason}
            </p>
          )}

          <div className="bg-page/70 border-line rounded-ctl mt-2 border px-3 py-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-ink text-xs font-medium">
                Ảnh hưởng trên dữ liệu hiện có
              </span>
              <span className="text-ink-muted text-[11px]">
                {preview
                  ? `${preview.total} văn bản đã phân loại`
                  : 'Đang tính…'}
              </span>
            </div>

            {preview ? (
              <>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {LEVEL_META.map(({ key, dotClass }) => (
                    <div
                      key={key}
                      className="bg-surface border-line rounded-ctl border px-2.5 py-1.5"
                    >
                      <span className="text-ink-muted flex items-center gap-1.5 text-[11px]">
                        <span className={`size-2 rounded-full ${dotClass}`} />
                        {CONFIDENCE_LABEL[key]}
                      </span>
                      <strong className="text-ink mt-0.5 block text-base font-semibold tabular-nums">
                        {preview[key]}
                      </strong>
                    </div>
                  ))}
                </div>
                <p className="text-ink-muted m-0 mt-2 text-[11px]">
                  {changed && baseline
                    ? deltaText(preview, baseline)
                    : 'Đang áp dụng ngưỡng hiện tại.'}
                  {previewDraft.isFetching && (
                    <span className="ml-1">Đang cập nhật…</span>
                  )}
                </p>
              </>
            ) : (
              <p className="text-ink-muted m-0 mt-2 text-xs">
                {!valid
                  ? 'Sửa ngưỡng về miền hợp lệ để xem ảnh hưởng.'
                  : previewDraft.isError
                    ? 'Không tính được ảnh hưởng với ngưỡng này.'
                    : 'Đang tính ảnh hưởng…'}
              </p>
            )}
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <Button
              variant="ghost"
              size="sm"
              icon={<RotateCcw size={14} />}
              disabled={isDefault || save.isPending}
              onClick={() => setDraft({ ...DEFAULT_CONFIDENCE_THRESHOLDS })}
            >
              Đặt lại mặc định
            </Button>
            <Button
              size="sm"
              icon={<Save size={14} />}
              loading={save.isPending}
              disabled={!changed || !valid}
              onClick={handleSave}
            >
              Lưu ngưỡng
            </Button>
          </div>
        </>
      )}
    </Card>
  );
}
