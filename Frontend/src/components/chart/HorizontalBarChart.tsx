import type { ComponentProps } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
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
import { useMediaQuery } from '@/hooks/useMediaQuery';

export interface HorizontalBarDatum {
  key: string;
  label: string;
  value: number;
  labelText: string;
  tooltipText: string;
  n: number;
}

type TooltipFormatter = NonNullable<
  ComponentProps<typeof ChartTooltipContent>['formatter']
>;

interface HorizontalBarChartProps {
  title: string;
  subtitle?: string;
  data: HorizontalBarDatum[];
  /** 100 cho biểu đồ tỷ lệ; bỏ trống cho biểu đồ số lượng. */
  max?: number;
  empty?: boolean;
  emptyMessage?: string;
}

const CHART_CONFIG = {
  value: { label: 'Giá trị', color: 'var(--chart-1)' },
};

export function HorizontalBarChart({
  title,
  subtitle,
  data,
  max,
  empty = false,
  emptyMessage = 'Chưa có văn bản đã xác nhận',
}: HorizontalBarChartProps) {
  const lowRows = data.filter((row) => row.n > 0 && row.n < 10);
  const isNarrow = useMediaQuery('(max-width: 639px)');
  const displayRows = isNarrow
    ? data.map((row) => ({
        ...row,
        labelText: row.labelText.split(' (')[0],
      }))
    : data;
  const formatter: TooltipFormatter = (_value, _name, item) => {
    const datum = item.payload as HorizontalBarDatum;

    return <span>{datum.tooltipText}</span>;
  };

  return (
    <Card className="flex h-full min-w-0 flex-col p-4">
      <div className="mb-2">
        <h2 className="m-0 text-base font-semibold">{title}</h2>
        {subtitle && (
          <p className="text-ink-muted m-0 mt-1 text-xs">{subtitle}</p>
        )}
      </div>

      {empty ? (
        <div className="text-ink-muted flex flex-1 flex-col items-center justify-center gap-1 py-8 text-center">
          <span className="text-2xl">—</span>
          <span className="text-xs">{emptyMessage}</span>
        </div>
      ) : (
        <>
          <ChartContainer
            config={CHART_CONFIG}
            className="h-64 w-full min-w-0"
            aria-label={title}
          >
            <BarChart
              accessibilityLayer
              data={displayRows}
              layout="vertical"
              margin={{
                top: 4,
                right: isNarrow ? 44 : 108,
                bottom: 4,
                left: 0,
              }}
            >
              <CartesianGrid
                horizontal={false}
                stroke="var(--color-line)"
                strokeOpacity={0.55}
              />
              <XAxis
                type="number"
                domain={max ? [0, max] : [0, 'auto']}
                ticks={
                  max
                    ? isNarrow
                      ? [0, 50, 100]
                      : [0, 25, 50, 75, 100]
                    : undefined
                }
                tickFormatter={max ? (value) => `${value}%` : undefined}
                axisLine={false}
                tickLine={false}
                fontSize={isNarrow ? 10 : 11}
              />
              <YAxis
                type="category"
                dataKey="label"
                width={isNarrow ? 96 : 108}
                axisLine={false}
                tickLine={false}
                fontSize={isNarrow ? 10 : 11}
              />
              <ChartTooltip
                cursor={{ fill: 'var(--color-line)', fillOpacity: 0.25 }}
                content={
                  <ChartTooltipContent hideLabel formatter={formatter} />
                }
              />
              <Bar
                dataKey="value"
                name="value"
                fill="var(--chart-1)"
                radius={[0, 4, 4, 0]}
                barSize={18}
                isAnimationActive={false}
              >
                {displayRows.map((row) => (
                  <Cell
                    key={row.key}
                    fillOpacity={row.n > 0 && row.n < 10 ? 0.55 : 1}
                  />
                ))}
                <LabelList
                  dataKey="labelText"
                  position="right"
                  offset={6}
                  fill="var(--color-ink)"
                  fontSize={isNarrow ? 10 : 11}
                />
              </Bar>
            </BarChart>
          </ChartContainer>

          {lowRows.length > 0 && (
            <p className="text-ink-muted m-0 mt-2 text-[11px]">
              Ít dữ liệu (n &lt; 10):{' '}
              {lowRows.map((row) => `${row.label} (n = ${row.n})`).join(', ')}
            </p>
          )}
        </>
      )}
    </Card>
  );
}
