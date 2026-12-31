import { Button } from '@/components/ui/Button';
import { FilterBar } from '@/components/ui/FilterBar';
import { FilterDate } from '@/components/ui/FilterDate';
import { FilterSelect } from '@/components/ui/FilterSelect';
import { TYPE_LABEL, TYPE_ORDER } from '@/constants/labels';
import { useUserOptions } from '@/hooks/useDocuments';
import type { DocumentType, StatsRangePreset } from '@/types';

const RANGE_OPTIONS: Array<{ value: StatsRangePreset; label: string }> = [
  { value: '7', label: '7 ngày' },
  { value: '30', label: '30 ngày' },
  { value: '90', label: '90 ngày' },
];

interface StatsFilterBarProps {
  preset: StatsRangePreset;
  from: string;
  to: string;
  types: DocumentType[];
  uploaderId: string;
  onPresetChange: (preset: StatsRangePreset) => void;
  onFromChange: (value: string) => void;
  onToChange: (value: string) => void;
  onTypesChange: (types: DocumentType[]) => void;
  onUploaderChange: (uploaderId: string) => void;
}

export function StatsFilterBar({
  preset,
  from,
  to,
  types,
  uploaderId,
  onPresetChange,
  onFromChange,
  onToChange,
  onTypesChange,
  onUploaderChange,
}: StatsFilterBarProps) {
  const users = useUserOptions();

  return (
    <FilterBar className="px-4 pb-3">
      <div className="flex w-full flex-wrap items-center gap-2">
        <div
          className="flex flex-wrap items-center gap-1"
          role="group"
          aria-label="Khoảng thời gian"
        >
          {RANGE_OPTIONS.map((option) => (
            <Button
              key={option.value}
              size="sm"
              variant={preset === option.value ? 'primary' : 'outline'}
              onClick={() => onPresetChange(option.value)}
            >
              {option.label}
            </Button>
          ))}
        </div>

        <FilterDate
          from={from}
          to={to}
          onFromChange={onFromChange}
          onToChange={onToChange}
          className="w-full sm:w-auto sm:min-w-64 sm:flex-1"
        />
      </div>

      <div className="grid w-full gap-2 sm:grid-cols-2">
        <FilterSelect<DocumentType>
          ariaLabel="Lọc theo loại văn bản"
          className="min-w-0"
          value={types.length === 1 ? types[0] : 'all'}
          onChange={(value) => onTypesChange(value === 'all' ? [] : [value])}
          allLabel="Tất cả loại"
          options={TYPE_ORDER.map((type) => ({
            value: type,
            label: TYPE_LABEL[type],
          }))}
        />

        <FilterSelect<string>
          ariaLabel="Lọc theo người tải lên"
          className="min-w-0"
          value={uploaderId}
          onChange={onUploaderChange}
          allLabel="Mọi người tải lên"
          options={(users.data ?? []).map((user) => ({
            value: String(user.id),
            label: user.fullName,
          }))}
        />
      </div>
    </FilterBar>
  );
}
