import type { LucideIcon } from 'lucide-react';
import { StatisticsCard } from '@/components/ui/Card';

interface StatCardProps {
  icon: LucideIcon;
  tone: string;
  accent: string;
  label: string;
  value: string;
  detail?: string;
  sampleSize: number;
  empty?: boolean;
  emptyMessage?: string;
}

export function StatCard({
  icon,
  tone,
  accent,
  label,
  value,
  detail,
  sampleSize,
  empty = false,
  emptyMessage = 'Chưa có văn bản đã xác nhận',
}: StatCardProps) {
  const lowData = !empty && sampleSize > 0 && sampleSize < 10;

  return (
    <StatisticsCard
      icon={icon}
      tone={tone}
      accent={accent}
      label={label}
      value={empty ? '—' : value}
      foot={empty ? emptyMessage : (detail ?? '')}
      muted={empty}
      lowData={lowData}
    />
  );
}
