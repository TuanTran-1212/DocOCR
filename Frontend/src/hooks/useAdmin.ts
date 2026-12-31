import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import * as admin from '@/services/adminService';
import type { UpdateUserInput } from '@/services/adminService';
import type { AuditLogQuery, ConfidenceThresholds, UserQuery } from '@/types';
import { queryKeys } from './queryKeys';

export function useUsers(query: UserQuery) {
  return useQuery({
    queryKey: queryKeys.usersList(query),
    queryFn: () => admin.listUsers(query),
  });
}

export function useUserMutations() {
  const queryClient = useQueryClient();

  const refreshUsers = () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.users });
    queryClient.invalidateQueries({ queryKey: ['audit'] });
  };

  const create = useMutation({
    mutationFn: admin.createUser,
    onSuccess: refreshUsers,
  });
  const update = useMutation({
    mutationFn: ({ id, input }: { id: number; input: UpdateUserInput }) =>
      admin.updateUser(id, input),
    onSuccess: refreshUsers,
  });
  const resetPassword = useMutation({
    mutationFn: (id: number) => admin.requestPasswordReset(id),
    onSuccess: refreshUsers,
  });
  const setLocked = useMutation({
    mutationFn: ({ id, locked }: { id: number; locked: boolean }) =>
      admin.setUserLocked(id, locked),
    onSuccess: refreshUsers,
  });

  return { create, update, resetPassword, setLocked };
}

export function useRules() {
  return useQuery({ queryKey: queryKeys.rules, queryFn: admin.listRules });
}

export function useRuleMutations() {
  const queryClient = useQueryClient();

  const refreshRules = () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.rules });
    queryClient.invalidateQueries({ queryKey: ['audit'] });
  };

  const toggle = useMutation({
    mutationFn: ({ id, enabled }: { id: number; enabled: boolean }) =>
      admin.setRuleEnabled(id, enabled),
    onSuccess: refreshRules,
  });

  return { toggle };
}

export function useThresholdSettings(enabled = true) {
  return useQuery({
    queryKey: queryKeys.thresholds,
    queryFn: admin.getThresholds,
    enabled,
    staleTime: 60_000,
  });
}

export function useThresholdPreview(
  thresholds: ConfidenceThresholds,
  enabled = true,
) {
  return useQuery({
    queryKey: queryKeys.thresholdPreview(thresholds),
    queryFn: () => admin.previewConfidence(thresholds),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });
}

export function useThresholdMutations() {
  const queryClient = useQueryClient();

  const save = useMutation({
    mutationFn: (thresholds: ConfidenceThresholds) =>
      admin.updateThresholds(thresholds),
    onSuccess: (saved) => {
      queryClient.setQueryData(queryKeys.thresholds, saved);
      queryClient.invalidateQueries({ queryKey: queryKeys.thresholds });
      queryClient.invalidateQueries({ queryKey: ['stats'] });
      queryClient.invalidateQueries({ queryKey: ['audit'] });
    },
  });

  return { save };
}

export function useLlmSettings() {
  return useQuery({
    queryKey: queryKeys.llmSettings,
    queryFn: admin.getLlmSettings,
    staleTime: 30_000,
  });
}

export function useLlmMutations() {
  const queryClient = useQueryClient();

  const setEnabled = useMutation({
    mutationFn: (enabled: boolean) => admin.setLlmEnabled(enabled),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.llmSettings });
      queryClient.invalidateQueries({ queryKey: ['audit'] });
    },
  });

  return { setEnabled };
}

export function useAuditLogs(query: AuditLogQuery) {
  return useQuery({
    queryKey: queryKeys.auditLogs(query),
    queryFn: () => admin.listAuditLogs(query),
  });
}

export function useAuditActions() {
  return useQuery({
    queryKey: ['audit', 'actions'],
    queryFn: admin.listAuditActions,
  });
}
