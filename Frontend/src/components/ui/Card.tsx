import type { HTMLAttributes, ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

export function Card({
  className = '',
  ...rest
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`rounded-ctl border-line bg-surface border shadow-sm ${className}`}
      {...rest}
    />
  );
}

export function StatisticsCard({
  icon: Icon,
  tone,
  accent,
  label,
  value,
  foot,
  className = '',
  muted = false,
  lowData = false,
}: {
  icon: LucideIcon;
  tone: string;
  accent: string;
  label: string;
  value: string;
  foot: string;
  className?: string;
  muted?: boolean;
  lowData?: boolean;
}) {
  return (
    <div
      className={`relative flex min-h-28 h-full flex-col overflow-hidden rounded-ctl border-line bg-surface p-3 text-[13px] shadow-sm ${className}`}
    >
      <span
        className={`absolute inset-y-0 left-0 w-1 ${accent}`}
        aria-hidden="true"
      />
      <div className="flex items-center gap-2">
        <div
          className={`w-8 h-8 sm:w-8.5 sm:h-8.5 flex shrink-0 items-center justify-center rounded-sm ${tone}`}
        >
          <Icon size={18} />
        </div>
        <span className="text-ink-muted min-w-0 text-[12px] leading-tight">
          {label}
        </span>
      </div>
      <strong
        className={`mt-1.5 block text-xl font-semibold tabular-nums sm:text-2xl ${
          muted ? 'text-ink-muted' : 'text-ink'
        } ${lowData ? 'opacity-70' : ''}`}
      >
        {value}
      </strong>
      <small className="text-ink-muted mt-1 block text-[10px] leading-snug sm:text-[9px]">
        {foot}
      </small>
    </div>
  );
}

export function PageHeader({
  topTitle = 'Quản lý tài liệu',
  title,
  subtitle,
  actions,
}: {
  topTitle?: string;
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-3 flex flex-wrap items-center gap-3 pt-4 pb-1">
      <div className="min-w-0 flex-1">
        <p className="text-primary mb-1 text-[10px] leading-tight font-medium tracking-[1px] uppercase">
          {topTitle}
        </p>
        <h1 className="text-ink m-0 mt-2 mb-2 truncate text-[24px] leading-tight font-bold">
          {title}
        </h1>
        <p className="text-ink-muted m-0 mt-0.5 text-[13px]">{subtitle}</p>
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2">{actions}</div>
      )}
    </div>
  );
}

export function TableHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-3 flex flex-wrap items-center gap-3 pb-1">
      <div className="min-w-0 flex-1">
        <h1 className="text-ink m-0 mt-2 text-[13px] font-bold">
          {title}
        </h1>
        <p className="text-ink-muted m-0 mt-0.5 text-[10px]">{subtitle}</p>
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2">{actions}</div>
      )}
    </div>
  );
}