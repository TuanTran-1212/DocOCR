import { Clock, Sparkles } from 'lucide-react';
import { DataState } from '@/components/data/DataState';
import { ConfidenceThresholdCard } from '@/components/domain/ConfidenceThresholdCard';
import { Card, PageHeader } from '@/components/ui/Card';
import { DataTable, Td, Th, Tr } from '@/components/ui/Table';
import { TYPE_LABEL } from '@/constants/labels';
import { useToast } from '@/contexts/ToastContext';
import {
  useLlmMutations,
  useLlmSettings,
  useRuleMutations,
  useRules,
} from '@/hooks/useAdmin';
import { errorMessage } from '@/services/errors';
import type { LlmStatus } from '@/types';
import { formatDateTime } from '@/utils/text';

const LLM_STATUS: Record<LlmStatus, { label: string; className: string }> = {
  ok: { label: 'Sẵn sàng', className: 'text-st-confirmed-fg' },
  quota_exhausted: {
    label: 'Hết lượt hôm nay',
    className: 'text-st-pending-fg',
  },
  key_missing: {
    label: 'Chưa cấu hình API key',
    className: 'text-st-failed-fg',
  },
  error: { label: 'Lỗi', className: 'text-st-failed-fg' },
};

export function RulesPage() {
  const toast = useToast();
  const rules = useRules();
  const llm = useLlmSettings();
  const { toggle } = useRuleMutations();
  const { setEnabled } = useLlmMutations();

  const handleToggle = async (ruleId: number, enabled: boolean) => {
    try {
      await toggle.mutateAsync({ id: ruleId, enabled });
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const handleLlmToggle = async (enabled: boolean) => {
    try {
      await setEnabled.mutateAsync(enabled);
      toast.success(enabled ? 'Đã bật dự phòng AI.' : 'Đã tắt dự phòng AI.');
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const llmData = llm.data;
  const llmStatus = llmData ? LLM_STATUS[llmData.status] : null;
  const quotaPercent =
    llmData && llmData.quotaLimit > 0
      ? Math.min(
          100,
          Math.round((llmData.quotaUsed / llmData.quotaLimit) * 100),
        )
      : 0;

  return (
    <>
      <PageHeader
        topTitle="Cấu hình AI"
        title="Quy tắc phân loại"
        subtitle="Thiết lập các điều kiện hỗ trợ hệ thống nhận diện loại văn bản."
      />
      <div className="bg-primary-soft/20 text-primary/90 border-primary/20 mb-5 flex items-center gap-3 rounded-sm border px-4 py-3">
        <Sparkles />
        <div>
          <b className="text-[12px]">Động cơ phân loại thông minh</b>
          <p className="text-[10px]">
            Bạn có thể bật/tắt để kiểm soát chất lượng toàn hệ thống.
          </p>
        </div>
      </div>

      <div className="mb-6 grid items-start gap-4 lg:grid-cols-2">
        <ConfidenceThresholdCard />

        <Card className="p-4">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <h2 className="m-0 text-base font-semibold">
                Dự phòng AI (Gemini)
              </h2>
              <p className="text-ink-muted m-0 mt-1 text-xs">
                Tự động dùng khi độ tin cậy OCR thấp
              </p>
            </div>
            <label className="flex shrink-0 items-center gap-2 text-xs">
              <input
                type="checkbox"
                role="switch"
                aria-label="Bật dự phòng AI"
                checked={llmData?.enabled ?? false}
                disabled={
                  !llmData ||
                  llmData.status === 'key_missing' ||
                  setEnabled.isPending
                }
                onChange={(event) => handleLlmToggle(event.target.checked)}
                className="accent-primary size-4 cursor-pointer"
              />
              <span>{llmData?.enabled ? 'Đang bật' : 'Đang tắt'}</span>
            </label>
          </div>

          {llmData ? (
            <>
              <div className="grid gap-2 sm:grid-cols-2">
                <div className="bg-page/70 border-line rounded-ctl border px-3 py-2">
                  <span className="text-ink-muted block text-[11px]">
                    Trạng thái
                  </span>
                  <span
                    className={`mt-1 flex items-center gap-1.5 text-sm font-semibold ${
                      llmStatus?.className ?? ''
                    }`}
                  >
                    <span className="size-2 rounded-full bg-current" />
                    {llmStatus?.label}
                  </span>
                </div>
                <div className="bg-page/70 border-line rounded-ctl border px-3 py-2">
                  <span className="text-ink-muted flex items-center gap-1 text-[11px]">
                    <Clock size={12} />
                    Đặt lại lúc
                  </span>
                  <span className="text-ink mt-1 block text-sm font-semibold tabular-nums">
                    {formatDateTime(llmData.quotaResetAt)}
                  </span>
                </div>
              </div>

              <div className="bg-page/70 border-line rounded-ctl mt-2 border px-3 py-2.5">
                <div className="flex items-end justify-between gap-2">
                  <div>
                    <span className="text-ink-muted block text-[11px]">
                      Lượt dự phòng AI đã dùng hôm nay
                    </span>
                    <span className="text-ink mt-0.5 block text-2xl leading-none font-semibold tabular-nums">
                      {llmData.quotaUsed}
                      <span className="text-ink-muted text-sm font-medium">
                        /{llmData.quotaLimit}
                      </span>
                    </span>
                  </div>
                  <span className="text-primary text-sm font-semibold tabular-nums">
                    {quotaPercent}%
                  </span>
                </div>
                <div className="bg-line/70 mt-2 h-2 overflow-hidden rounded-full">
                  <div
                    className={`h-full rounded-full ${
                      llmData.status === 'quota_exhausted'
                        ? 'bg-st-pending-fg'
                        : 'bg-primary'
                    }`}
                    style={{ width: `${quotaPercent}%` }}
                  />
                </div>
              </div>

              {llmData.status === 'quota_exhausted' && (
                <p className="text-st-pending-fg m-0 mt-2 text-[11px]">
                  Đã hết lượt hôm nay — quay về dùng PaddleOCR.
                </p>
              )}
              {llmData.status === 'key_missing' && (
                <p className="text-st-failed-fg m-0 mt-2 text-[11px]">
                  Chưa cấu hình API key nên không thể bật.
                </p>
              )}
              {llmData.lastError && (
                <p className="text-st-failed-fg m-0 mt-2 text-[11px]">
                  Lỗi gần nhất: {llmData.lastError}
                </p>
              )}
            </>
          ) : (
            <p className="text-ink-muted m-0 text-xs">
              {llm.isLoading ? 'Đang tải…' : 'Chưa có dữ liệu.'}
            </p>
          )}
        </Card>
      </div>

      <DataState
        isLoading={rules.isLoading}
        error={rules.error}
        isEmpty={(rules.data?.length ?? 0) === 0}
        onRetry={() => rules.refetch()}
        emptyTitle="Chưa có quy tắc nào"
      >
        <DataTable
          tableClassName="min-w-[760px]"
          columns={[
            { width: '18%' },
            { width: '32%' },
            { width: '10%' },
            { width: '10%' },
            { width: '18%' },
            { width: '12%' },
          ]}
          head={
            <>
              <Th className="text-ink-muted px-4">Loại văn bản</Th>
              <Th className="text-ink-muted px-4">Từ khóa / mẫu</Th>
              <Th className="text-ink-muted px-4">Kiểu</Th>
              <Th className="text-ink-muted px-4">Trọng số</Th>
              <Th className="text-ink-muted px-4">Vị trí áp dụng</Th>
              <Th className="text-ink-muted px-4">Bật</Th>
            </>
          }
        >
          {rules.data?.map((rule) => (
            <Tr key={rule.id} className={rule.enabled ? '' : 'opacity-50'}>
              <Td
                truncate
                title={TYPE_LABEL[rule.documentType]}
                className="px-4 font-medium"
              >
                {TYPE_LABEL[rule.documentType]}
              </Td>
              <Td
                truncate
                title={rule.pattern}
                className="px-4 font-mono text-[13px]"
              >
                {rule.pattern}
              </Td>
              <Td className="px-4">{rule.isRegex ? 'Regex' : 'Từ khóa'}</Td>
              <Td className="px-4 tabular-nums">{rule.weight}</Td>
              <Td
                truncate
                title={rule.position}
                className="text-ink-muted px-4"
              >
                {rule.position}
              </Td>
              <Td className="px-4">
                <input
                  type="checkbox"
                  role="switch"
                  aria-label={`Bật quy tắc ${rule.pattern}`}
                  checked={rule.enabled}
                  onChange={(event) =>
                    handleToggle(rule.id, event.target.checked)
                  }
                  className="accent-primary size-4 cursor-pointer"
                />
              </Td>
            </Tr>
          ))}
        </DataTable>
      </DataState>
    </>
  );
}
