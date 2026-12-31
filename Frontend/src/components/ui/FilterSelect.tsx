import { Select } from './Field';

export interface FilterOption<T extends string> {
  value: T;
  label: string;
}

interface FilterSelectProps<T extends string> {
  ariaLabel: string;
  value: T | 'all';
  onChange: (value: T | 'all') => void;
  allLabel: string;
  options: readonly FilterOption<T>[];
  className?: string;
}

export function FilterSelect<T extends string>({
  ariaLabel,
  value,
  onChange,
  allLabel,
  options,
  className,
}: FilterSelectProps<T>) {
  return (
    <Select
      aria-label={ariaLabel}
      className={className}
      value={value}
      onChange={(event) => onChange(event.target.value as T | 'all')}
    >
      <option value="all">{allLabel}</option>
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </Select>
  );
}
