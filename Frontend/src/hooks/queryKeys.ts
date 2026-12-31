import type {
  AuditLogQuery,
  ConfidenceThresholds,
  DocumentQuery,
  StatsFilters,
  UserQuery,
} from '@/types';

export const queryKeys = {
  list: (query: DocumentQuery) => ['documents', 'list', query] as const,
  detail: (documentId: number) => ['documents', 'detail', documentId] as const,
  queue: ['documents', 'queue'] as const,
  batch: (ids: number[]) => ['documents', 'batch', ids] as const,
  summary: ['documents', 'summary'] as const,
  users: ['users'] as const, // primary key, dùng cho invalidation prefix
  usersList: (query: UserQuery) => ['users', 'list', query] as const,
  userOptions: ['users', 'options'] as const,
  rules: ['rules'] as const,
  thresholds: ['settings', 'thresholds'] as const,
  thresholdPreviews: ['settings', 'thresholds', 'preview'] as const,
  thresholdPreview: (thresholds: ConfidenceThresholds) =>
    [
      'settings',
      'thresholds',
      'preview',
      thresholds.classifyMedium,
      thresholds.classifyHigh,
    ] as const,
  llmSettings: ['llm', 'settings'] as const,
  auditLogs: (query: AuditLogQuery) => ['audit', 'logs', query] as const,
  stats: (filters: StatsFilters) => ['stats', 'report', filters] as const,
};
