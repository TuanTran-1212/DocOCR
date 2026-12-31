import { Input } from './Field';

interface FilterDateProps {
  from: string;
  to: string;
  onFromChange: (value: string) => void;
  onToChange: (value: string) => void;
  fromLabel?: string;
  toLabel?: string;
  className?: string;
}

export function FilterDate({
  from,
  to,
  onFromChange,
  onToChange,
  fromLabel = 'Từ ngày',
  toLabel = 'Đến ngày',
  className = '',
}: FilterDateProps) {
  const handleFromChange = (value: string) => {
    onFromChange(value);
    if (value && to && value > to) {
      onToChange('');
    }
  };

  const handleToChange = (value: string) => {
    onToChange(value);
    if (value && from && value < from) {
      onFromChange('');
    }
  };

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <Input
        type="date"
        aria-label={fromLabel}
        value={from}
        max={to || undefined}
        onChange={(event) => handleFromChange(event.target.value)}
        className="min-w-0 flex-1"
      />
      <span className="text-ink-muted text-sm">–</span>
      <Input
        type="date"
        aria-label={toLabel}
        value={to}
        min={from || undefined}
        onChange={(event) => handleToChange(event.target.value)}
        className="min-w-0 flex-1"
      />
    </div>
  );
}
