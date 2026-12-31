import type { ComponentProps } from 'react';
import { Cell, Label, Pie, PieChart } from 'recharts';
import { Card } from '@/components/ui/Card';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';
import type { ChartConfig } from '@/components/ui/chart';
import { TYPE_LABEL, TYPE_ORDER } from '@/constants/labels';
import type { DocumentType, StatsResponse } from '@/types';

type TooltipFormatter = NonNullable<
  ComponentProps<typeof ChartTooltipContent>['formatter']
>;

const TYPE_COLORS: Record<DocumentType, string> = {
  CongVan: 'var(--chart-1)',
  QuyetDinh: 'var(--chart-2)',
  ThongBao: 'var(--chart-3)',
  BienBan: 'var(--chart-4)',
  Khac: 'var(--chart-5)',
};

const CHART_CONFIG = Object.fromEntries(
  TYPE_ORDER.map((type) => [
    type,
    { label: TYPE_LABEL[type], color: TYPE_COLORS[type] },
  ]),
) satisfies ChartConfig;

interface DonutDatum {
  type: DocumentType;
  label: string;
  count: number;
  fill: string;
  color: string;
  percent: number;
  tooltipText: string;
}

interface TypeDonutChartProps {
  data: StatsResponse['countByType'];
  emptyMessage?: string;
}

export function DonutChart({
  data,
  emptyMessage = 'Chưa có văn bản đã phân loại',
}: TypeDonutChartProps) {
  const rows: DonutDatum[] = TYPE_ORDER.map((type) => {
    const count = data.find((row) => row.type === type)?.count ?? 0;

    return {
      type,
      label: TYPE_LABEL[type],
      count,
      fill: `var(--color-${type})`,
      color: TYPE_COLORS[type],
      percent: 0,
      tooltipText: '',
    };
  });
  const total = rows.reduce((sum, row) => sum + row.count, 0);
  const slices = rows
    .filter((row) => row.count > 0)
    .map((row) => {
      const percent = total > 0 ? Math.round((row.count / total) * 100) : 0;

      return {
        ...row,
        percent,
        tooltipText: `${row.label}: ${row.count} (${percent}%)`,
      };
    });
  const formatter: TooltipFormatter = (_value, _name, item) => {
    const datum = item.payload as DonutDatum;

    return <span>{datum.tooltipText}</span>;
  };

  return (
    <Card className="flex h-full flex-col p-4">
      <div className="mb-2">
        <h2 className="m-0 text-base font-semibold">Số văn bản theo loại</h2>
        <p className="text-ink-muted m-0 mt-1 text-xs">
          Theo số loại văn bản hiện tại của hệ thống
        </p>
      </div>

      {total === 0 ? (
        <div className="text-ink-muted flex flex-1 flex-col items-center justify-center gap-1 text-center">
          <span className="text-2xl">—</span>
          <span className="text-xs">{emptyMessage}</span>
        </div>
      ) : (
        <div className="grid flex-1 items-center gap-4">
          <ChartContainer
            config={CHART_CONFIG}
            className="mx-auto aspect-square w-full max-w-60"
            aria-label="Số văn bản theo loại"
          >
            <PieChart>
              <ChartTooltip
                cursor={false}
                content={
                  <ChartTooltipContent hideLabel formatter={formatter} />
                }
              />
              <Pie
                data={slices}
                dataKey="count"
                nameKey="label"
                innerRadius={58}
                outerRadius={88}
                stroke="var(--color-surface)"
                strokeWidth={2}
                isAnimationActive={false}
              >
                {slices.map((slice) => (
                  <Cell key={slice.type} fill={slice.fill} />
                ))}
                <Label
                  content={({ viewBox }) => {
                    if (viewBox && 'cx' in viewBox && 'cy' in viewBox) {
                      return (
                        <text
                          x={viewBox.cx}
                          y={viewBox.cy}
                          textAnchor="middle"
                          dominantBaseline="middle"
                        >
                          <tspan
                            x={viewBox.cx}
                            y={viewBox.cy}
                            className="fill-ink text-3xl font-bold"
                          >
                            {total.toLocaleString('vi-VN')}
                          </tspan>
                          <tspan
                            x={viewBox.cx}
                            y={(viewBox.cy || 0) + 22}
                            className="fill-ink-muted text-xs"
                          >
                            văn bản
                          </tspan>
                        </text>
                      );
                    }

                    return null;
                  }}
                />
              </Pie>
            </PieChart>
          </ChartContainer>

          <ul
            className="m-0 grid list-none gap-2 p-0"
            aria-label="Chú giải số văn bản theo loại"
          >
            {rows.map((row) => (
              <li
                key={row.type}
                className="flex items-center justify-between gap-2 text-xs"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-xs"
                    style={{ backgroundColor: row.color }}
                    aria-hidden="true"
                  />
                  <span className="text-ink-muted truncate">{row.label}</span>
                </span>

                <span className="text-ink shrink-0 font-medium tabular-nums">
                  {row.count} (
                  {total > 0 ? Math.round((row.count / total) * 100) : 0}%)
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}
