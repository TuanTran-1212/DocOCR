import { useMemo, type ReactNode } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { ThresholdsContext } from '@/contexts/thresholdsStore';
import { useThresholdSettings } from '@/hooks/useAdmin';
import { DEFAULT_CONFIDENCE_THRESHOLDS } from '@/utils/confidence';

/**
 * Nguồn duy nhất cho ngưỡng tin cậy ở frontend: đọc từ GET /api/admin/settings một lần cho cả phiên.
 * Trong lúc tải dùng mặc định giống backend để không nháy sai màu mức tin cậy.
 */
export function ThresholdsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const query = useThresholdSettings(!!user);
  const thresholds = query.data ?? DEFAULT_CONFIDENCE_THRESHOLDS;
  const value = useMemo(() => ({ thresholds }), [thresholds]);

  return (
    <ThresholdsContext.Provider value={value}>
      {children}
    </ThresholdsContext.Provider>
  );
}
