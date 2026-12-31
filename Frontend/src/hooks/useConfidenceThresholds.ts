import { useContext } from 'react';
import { ThresholdsContext } from '@/contexts/thresholdsStore';
import type { ConfidenceThresholds } from '@/types';

export function useConfidenceThresholds(): ConfidenceThresholds {
  const context = useContext(ThresholdsContext);

  if (!context) {
    throw new Error(
      'useConfidenceThresholds phải được dùng bên trong <ThresholdsProvider>',
    );
  }

  return context.thresholds;
}
