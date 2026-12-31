import type { ReactNode } from 'react';
import { DataState } from '@/components/data/DataState';
import { ConfidenceChart } from '@/components/chart/ConfidenceChart';
import { HorizontalBarChart } from '@/components/chart/HorizontalBarChart';
import type { HorizontalBarDatum } from '@/components/chart/HorizontalBarChart';
import { StatCard } from '@/components/chart/StatCard';
import { StatsFilterBar } from '@/components/chart/StatsFilterBar';
import { StatsSkeleton } from '@/components/chart/StatsSkeleton';
import { DonutChart } from '@/components/chart/DonutChart';
import { Button } from '@/components/ui/Button';
import { Card, PageHeader, TableHeader } from '@/components/ui/Card';
import { FIELDS_BY_TYPE } from '@/constants/fields';
import { TYPE_LABEL } from '@/constants/labels';
import { useStats } from '@/hooks/useStats';
import { useStatsFilters } from '@/hooks/useStatsFilters';
import type { StatsResponse } from '@/types';
import { CheckCircle2, Pencil, Sparkles, X } from 'lucide-react';

function percentText(value: number, total: number): string {
  return total > 0 ? `${Math.round((value / total) * 100)}%` : '—';
}

function formatDay(value: string): string {
  const [year, month, day] = value.split('-');

  return year && month && day ? `${day}/${month}` : value;
}

function fieldLabel(key: string): string {
  return (
    FIELDS_BY_TYPE.CongVan.find((field) => field.key === key)?.label ?? key
  );
}

export function StatsPage() {
  const {
    filters,
    preset,
    setPreset,
    setFrom,
    setTo,
    setTypes,
    setUploaderId,
    reset,
  } = useStatsFilters();
  const stats = useStats(filters);

  let body: ReactNode = null;

  if (stats.isLoading) {
    body = <StatsSkeleton />;
  } else if (stats.error) {
    body = (
      <DataState
        isLoading={false}
        error={stats.error}
        isEmpty={false}
        onRetry={() => stats.refetch()}
      >
        {null}
      </DataState>
    );
  } else if (!stats.data) {
    body = null;
  } else if (stats.data.totalDocuments === 0) {
    body = (
      <DataState
        isLoading={false}
        error={null}
        isEmpty
        emptyTitle="Không có văn bản nào trong khoảng lọc"
        emptyHint="Thử nới khoảng thời gian hoặc bỏ bớt bộ lọc loại văn bản / người tải lên."
      >
        {null}
      </DataState>
    );
  } else {
    body = <StatsReport data={stats.data} />;
  }
  return (
    <>
      <PageHeader
        topTitle="Đo lường chất lượng"
        title="Thống kê"
        subtitle="Chất lượng phân loại và trích xuất trên văn bản đã xác nhận."
      />
      <Card className="overflow-hidden py-3">
        <div className="px-4">
          <TableHeader
            title="Số liệu thống kê"
            subtitle="Xem thống kê chi tiết theo từng giai đoạn"
            actions={
              <Button
                icon={<X size={14} />}
                variant="ghost"
                size="sm"
                onClick={reset}
              >
                Xóa bộ lọc
              </Button>
            }
          />
        </div>
        <StatsFilterBar
          preset={preset}
          from={filters.from}
          to={filters.to}
          types={filters.types}
          uploaderId={filters.uploaderId}
          onPresetChange={setPreset}
          onFromChange={setFrom}
          onToChange={setTo}
          onTypesChange={setTypes}
          onUploaderChange={setUploaderId}
        />
      </Card>
      <div className="text-primary flex flex-wrap items-center justify-center">
        <Sparkles />
        <Card className="border-primary/30 bg-primary-soft my-3 ml-1 w-fit max-w-full rounded-full border px-3 py-2 text-center text-[14px] font-medium">
          Tổng {stats.data ? stats.data.totalDocuments : '—'} văn bản được tải
          lên từ {formatDay(filters.from)} đến {formatDay(filters.to)}
        </Card>
      </div>
      {body}
    </>
  );
  function StatsReport({ data }: { data: StatsResponse }) {
    const confirmedEmpty = data.sampleSize === 0;
    const accuracyEmpty = data.accuracy.total === 0;
    const fieldEmpty = data.fieldCorrection.total === 0;
    const accuracyRows: HorizontalBarDatum[] = data.accuracyByType.map(
      (row) => {
        const percent =
          row.total > 0 ? Math.round((row.correct / row.total) * 100) : 0;
        return {
          key: row.type,
          label: TYPE_LABEL[row.type],
          value: percent,
          labelText:
            row.total > 0 ? `${row.correct}/${row.total} (${percent}%)` : '—',
          tooltipText:
            row.total > 0
              ? `${TYPE_LABEL[row.type]}: ${row.correct}/${row.total} (${percent}%)`
              : `${TYPE_LABEL[row.type]}: chưa có văn bản đã xác nhận`,
          n: row.total,
        };
      },
    );
    const correctionRows: HorizontalBarDatum[] = data.correctionByField
      .map((row) => {
        const percent =
          row.total > 0 ? Math.round((row.corrected / row.total) * 100) : 0;

        return {
          key: row.field,
          label: fieldLabel(row.field),
          value: percent,
          labelText:
            row.total > 0 ? `${row.corrected}/${row.total} (${percent}%)` : '—',
          tooltipText:
            row.total > 0
              ? `${fieldLabel(row.field)}: ${row.corrected}/${row.total} (${percent}%)`
              : `${fieldLabel(row.field)}: chưa có trường để đo`,
          n: row.total,
        };
      })
      .sort((left, right) => right.value - left.value);

    return (
      <>
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-2">
          <StatCard
            icon={CheckCircle2}
            tone="bg-green-100 text-green-600"
            accent="bg-green-500"
            label="Chính xác phân loại"
            value={percentText(data.accuracy.correct, data.accuracy.total)}
            detail={`${data.accuracy.correct}/${data.accuracy.total} văn bản`}
            sampleSize={data.accuracy.total}
            empty={accuracyEmpty}
            emptyMessage={
              confirmedEmpty
                ? 'Chưa có văn bản đã xác nhận'
                : 'Chưa có dự đoán để đối chiếu'
            }
          />
          <StatCard
            icon={Pencil}
            tone="bg-yellow-100 text-yellow-600"
            accent="bg-yellow-500"
            label="Trường phải sửa"
            value={percentText(
              data.fieldCorrection.corrected,
              data.fieldCorrection.total,
            )}
            detail={`${data.fieldCorrection.corrected}/${data.fieldCorrection.total} trường`}
            sampleSize={data.fieldCorrection.total}
            empty={fieldEmpty}
            emptyMessage={
              confirmedEmpty
                ? 'Chưa có văn bản đã xác nhận'
                : 'Chưa có trường để đo'
            }
          />
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-3">
          <div className="min-w-0 lg:col-span-1">
            <DonutChart data={data.countByType} />
          </div>

          <div className="min-w-0 lg:col-span-2">
            <HorizontalBarChart
              title="Độ chính xác theo loại"
              subtitle="Chỉ tính văn bản đã xác nhận"
              data={accuracyRows}
              max={100}
              empty={accuracyEmpty}
              emptyMessage={
                confirmedEmpty
                  ? 'Chưa có văn bản đã xác nhận'
                  : 'Chưa có dự đoán để đối chiếu'
              }
            />
          </div>
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-3">
          <div className="min-w-0 lg:col-span-2">
            <HorizontalBarChart
              title="Tỷ lệ trường phải sửa theo trường"
              subtitle="Đơn vị: trường · loại trừ văn bản nhập tay"
              data={correctionRows}
              max={100}
              empty={fieldEmpty}
              emptyMessage={
                confirmedEmpty
                  ? 'Chưa có văn bản đã xác nhận'
                  : 'Chưa có trường để đo'
              }
            />
          </div>
          <div className="min-w-0 lg:col-span-1">
            <ConfidenceChart data={data.confidenceLevels} />
          </div>
        </div>
      </>
    );
  }
}
