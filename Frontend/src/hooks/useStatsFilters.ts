import { useSearchParams } from 'react-router-dom';
import { TYPE_ORDER } from '@/constants/labels';
import type { DocumentType, StatsFilters, StatsRangePreset } from '@/types';

const RANGE_PARAM = 'range';
const FROM_PARAM = 'from';
const TO_PARAM = 'to';
const TYPES_PARAM = 'types';
const UPLOADER_PARAM = 'uploader';

function toInputDate(date: Date): string {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function daysAgo(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() - days);

  return toInputDate(date);
}

function defaultRange(preset: StatsRangePreset): {
  from: string;
  to: string;
} {
  const days = preset === 'custom' ? 30 : Number(preset);

  return { from: daysAgo(days - 1), to: toInputDate(new Date()) };
}

function parsePreset(value: string | null): StatsRangePreset {
  if (value === '7' || value === '30' || value === '90' || value === 'custom') {
    return value;
  }

  return '30';
}

function parseTypes(value: string | null): DocumentType[] {
  if (!value) return [];

  const selected = value.split(',').filter(Boolean);

  return TYPE_ORDER.filter((type) => selected.includes(type));
}

function parseRange(
  searchParams: URLSearchParams,
  preset: StatsRangePreset,
): { from: string; to: string } {
  const fallback = defaultRange(preset);
  const from = searchParams.get(FROM_PARAM) || fallback.from;
  const to = searchParams.get(TO_PARAM) || fallback.to;

  return from <= to ? { from, to } : { from: to, to: from };
}

export function useStatsFilters() {
  const [searchParams, setSearchParams] = useSearchParams();
  const preset = parsePreset(searchParams.get(RANGE_PARAM));
  const { from, to } = parseRange(searchParams, preset);
  const types = parseTypes(searchParams.get(TYPES_PARAM));
  const uploaderId = searchParams.get(UPLOADER_PARAM) || 'all';

  const filters: StatsFilters = { from, to, types, uploaderId };

  const defaultFilters: StatsFilters = {
    ...defaultRange('30'),
    types: [],
    uploaderId: 'all',
  };

  const hasFilter =
    from !== defaultFilters.from ||
    to !== defaultFilters.to ||
    types.length > 0 ||
    uploaderId !== 'all';

  const write = (
    next: Partial<{
      preset: StatsRangePreset;
      from: string;
      to: string;
      types: DocumentType[];
      uploaderId: string;
    }>,
  ) => {
    const params = new URLSearchParams(searchParams);
    const nextPreset = next.preset ?? preset;
    const nextFrom = next.from ?? from;
    const nextTo = next.to ?? to;
    const nextTypes = next.types ?? types;
    const nextUploader = next.uploaderId ?? uploaderId;

    params.set(RANGE_PARAM, nextPreset);
    params.set(FROM_PARAM, nextFrom);
    params.set(TO_PARAM, nextTo);

    if (nextTypes.length && nextTypes.length < TYPE_ORDER.length) {
      params.set(TYPES_PARAM, nextTypes.join(','));
    } else {
      params.delete(TYPES_PARAM);
    }

    if (nextUploader && nextUploader !== 'all') {
      params.set(UPLOADER_PARAM, nextUploader);
    } else {
      params.delete(UPLOADER_PARAM);
    }

    setSearchParams(params, { replace: true });
  };

  const setPreset = (nextPreset: StatsRangePreset) => {
    if (nextPreset === 'custom') {
      write({ preset: nextPreset });
      return;
    }

    const range = defaultRange(nextPreset);
    write({ preset: nextPreset, ...range });
  };

  const setFrom = (value: string) => {
    write({
      preset: 'custom',
      from: value,
      to: value && value > to ? value : to,
    });
  };

  const setTo = (value: string) => {
    write({
      preset: 'custom',
      from: value && value < from ? value : from,
      to: value,
    });
  };

  const setTypes = (nextTypes: DocumentType[]) => {
    const ordered = TYPE_ORDER.filter((type) => nextTypes.includes(type));
    write({ types: ordered.length === TYPE_ORDER.length ? [] : ordered });
  };

  const setUploaderId = (nextUploaderId: string) => {
    write({ uploaderId: nextUploaderId });
  };

  const reset = () => {
    const params = new URLSearchParams(searchParams);

    params.delete(RANGE_PARAM);
    params.delete(FROM_PARAM);
    params.delete(TO_PARAM);
    params.delete(TYPES_PARAM);
    params.delete(UPLOADER_PARAM);
    setSearchParams(params, { replace: true });
  };

  return {
    filters,
    preset,
    hasFilter,
    setPreset,
    setFrom,
    setTo,
    setTypes,
    setUploaderId,
    reset,
  };
}
