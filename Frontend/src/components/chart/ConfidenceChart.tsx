import type { ComponentProps } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  XAxis,
  YAxis,
} from 'recharts';
import { Card } from '@/components/ui/Card';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';
import { CONFIDENCE_LABEL, CONFIDENCE_ORDER } from '@/constants/labels';
import type { StatsResponse } from '@/types';

type TooltipFormatter = NonNullable<
  ComponentProps<typeof ChartTooltipContent>['formatter']
>;

interface ConfidenceDatum {
  key: string;
  label: string;
  count: number;
  tooltipText: string;
}

const CHART_CONFIG = {
  count: { label: 'Số văn bản', color: 'var(--chart-1)' },
};

export function ConfidenceChart({
  data,
}: {
  data: StatsResponse['confidenceLevels'];
}) {
  // Luôn vẽ theo thứ tự thấp → cao, kể cả nếu nguồn dữ liệu trả thứ tự khác.
  const rows: ConfidenceDatum[] = [...data]
    .sort(
      (left, right) =>
        CONFIDENCE_ORDER.indexOf(left.level) -
        CONFIDENCE_ORDER.indexOf(right.level),
    )
    .map((row) => ({
      key: row.level,
      label: CONFIDENCE_LABEL[row.level],
      count: row.count,
      tooltipText: `${CONFIDENCE_LABEL[row.level]}: ${row.count} văn bản`,
    }));
  const formatter: TooltipFormatter = (_value, _name, item) => {
    const datum = item.payload as ConfidenceDatum;

    return <span>{datum.tooltipText}</span>;
  };

  return (
    <Card className="flex h-full flex-col p-4">
      <div className="mb-2">
        <h2 className="m-0 text-base font-semibold">Phân bố độ tin cậy</h2>
        <p className="text-ink-muted m-0 mt-1 text-xs">
          Số văn bản đã phân loại theo mức độ tin cậy
        </p>
      </div>

      <ChartContainer
        config={CHART_CONFIG}
        className="h-64 w-full"
        aria-label="Phân bố độ tin cậy"
      >
        <BarChart
          accessibilityLayer
          data={rows}
          margin={{ top: 24, right: 8, bottom: 4, left: 0 }}
        >
          <CartesianGrid
            vertical={false}
            stroke="var(--color-line)"
            strokeOpacity={0.55}
          />
          <XAxis
            dataKey="label"
            axisLine={false}
            tickLine={false}
            fontSize={11}
          />
          <YAxis
            allowDecimals={false}
            width={32}
            axisLine={false}
            tickLine={false}
            fontSize={11}
          />
          <ChartTooltip
            cursor={{ fill: 'var(--color-line)', fillOpacity: 0.25 }}
            content={<ChartTooltipContent hideLabel formatter={formatter} />}
          />
          <Bar
            dataKey="count"
            name="count"
            fill="var(--chart-1)"
            radius={[4, 4, 0, 0]}
            barSize={44}
            isAnimationActive={false}
          >
            <LabelList
              dataKey="count"
              position="top"
              offset={6}
              fill="var(--color-ink)"
              fontSize={11}
            />
          </Bar>
        </BarChart>
      </ChartContainer>
    </Card>
  );
}
