import { FIELDS_BY_TYPE } from '@/constants/fields';
import type {
  ConfidenceLevel,
  ConfidencePreview,
  ConfidenceThresholds,
  DocumentField,
  DocumentType,
} from '@/types';

export const DEFAULT_CONFIDENCE_THRESHOLDS: ConfidenceThresholds = {
  classifyHigh: 0.85,
  classifyMedium: 0.6,
};

export interface ConfidencePreset {
  id: 'flexible' | 'balanced' | 'cautious';
  label: string;
  description: string;
  thresholds: ConfidenceThresholds;
}

// Xếp từ thấp đến cao theo mức chặt của ngưỡng (Trung bình trước, Cao sau).
export const CONFIDENCE_PRESETS: readonly ConfidencePreset[] = [
  {
    id: 'flexible',
    label: 'Linh hoạt',
    description: 'Giảm việc rà soát, chấp nhận rủi ro bỏ sót cao hơn.',
    thresholds: { classifyMedium: 0.5, classifyHigh: 0.75 },
  },
  {
    id: 'balanced',
    label: 'Cân bằng',
    description: 'Mặc định — cân bằng giữa độ tin cậy và khối lượng rà soát.',
    thresholds: { classifyMedium: 0.6, classifyHigh: 0.85 },
  },
  {
    id: 'cautious',
    label: 'Thận trọng',
    description: 'Nhiều văn bản bị đánh dấu cần rà soát hơn, giảm rủi ro phân loại sai.',
    thresholds: { classifyMedium: 0.7, classifyHigh: 0.9 },
  },
];

export function isValidThresholds(thresholds: ConfidenceThresholds): boolean {
  return (
    thresholds.classifyMedium > 0 &&
    thresholds.classifyMedium < thresholds.classifyHigh &&
    thresholds.classifyHigh <= 1
  );
}

export function sameThresholds(
  left: ConfidenceThresholds,
  right: ConfidenceThresholds,
): boolean {
  return (
    Math.abs(left.classifyHigh - right.classifyHigh) < 1e-9 &&
    Math.abs(left.classifyMedium - right.classifyMedium) < 1e-9
  );
}

export function getConfidenceLevel(
  value: number,
  thresholds: ConfidenceThresholds,
): ConfidenceLevel {
  if (value >= thresholds.classifyHigh) return 'high';
  if (value >= thresholds.classifyMedium) return 'medium';
  return 'low';
}

export function countConfidenceLevels(
  values: Iterable<number>,
  thresholds: ConfidenceThresholds,
): ConfidencePreview {
  const counts: ConfidencePreview = { total: 0, low: 0, medium: 0, high: 0 };

  for (const value of values) {
    counts.total += 1;
    counts[getConfidenceLevel(value, thresholds)] += 1;
  }

  return counts;
}

/**
 * Độ tin cậy tổng của văn bản = trung bình confidence các trường của loại văn bản.
 * Trường thiếu hoặc để trống được tính là 0, nên kết quả phản ánh đúng độ đầy đủ.
 */
export function computeOverallConfidence(
  fields: DocumentField[],
  type: DocumentType,
): number {
  const configs = FIELDS_BY_TYPE[type];
  if (configs.length === 0) return 0;

  const total = configs.reduce((sum, config) => {
    const field = fields.find((item) => item.key === config.key);
    if (!field || field.value.trim() === '') {
      return sum;
    }

    return sum + Math.min(1, Math.max(0, field.confidence));
  }, 0);

  return total / configs.length;
}

export function formatPercent(value: number): string {
  return `${Math.round(value * 100)}%`;
}
