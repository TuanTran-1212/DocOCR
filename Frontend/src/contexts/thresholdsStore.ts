import { createContext } from 'react';
import type { ConfidenceThresholds } from '@/types';

export interface ThresholdsState {
  thresholds: ConfidenceThresholds;
}

export const ThresholdsContext = createContext<ThresholdsState | null>(null);
