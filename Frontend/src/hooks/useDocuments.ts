import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { PROCESSING_STATUSES } from '@/constants/labels';
import * as docs from '@/services/documentService';
import * as admin from '@/services/adminService';
import type { DocumentQuery, DocumentStatus } from '@/types';
import { queryKeys } from './queryKeys';

const POLL_MS = 3000;

function isProcessing(status: DocumentStatus): boolean {
  return PROCESSING_STATUSES.includes(status);
}

// Polling 3 giây khi còn văn bản đang xử lý
export function useDocumentList(query: DocumentQuery) {
  return useQuery({
    queryKey: queryKeys.list(query),
    queryFn: () => docs.listDocuments(query),
    placeholderData: keepPreviousData,
    refetchInterval: (query) => {
      const items = query.state.data?.items ?? [];
      return items.some((document) => isProcessing(document.status))
        ? POLL_MS
        : false;
    },
  });
}

export function useDocument(id: number) {
  return useQuery({
    queryKey: queryKeys.detail(id),
    queryFn: () => docs.getDocument(id),
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      return status && isProcessing(status) ? POLL_MS : false;
    },
  });
}

export function useReviewQueue() {
  return useQuery({ queryKey: queryKeys.queue, queryFn: docs.listReviewQueue });
}

// Theo dõi lô tệp vừa tải lên ở trang Tải lên; poll khi còn văn bản đang xử lý. */
export function useUploadedBatch(ids: number[]) {
  return useQuery({
    queryKey: queryKeys.batch(ids),
    queryFn: () => docs.getDocumentsByIds(ids),
    enabled: ids.length > 0,
    placeholderData: keepPreviousData,
    refetchInterval: (query) => {
      const items = query.state.data ?? [];
      return items.some((document) => isProcessing(document.status))
        ? POLL_MS
        : false;
    },
  });
}

// Số liệu 4 thẻ ở trang Kho văn bản; tự làm mới khi còn văn bản đang xử lý.
export function useDocumentSummary() {
  return useQuery({
    queryKey: queryKeys.summary,
    queryFn: docs.getDocumentSummary,
    refetchInterval: (query) =>
      query.state.data?.processing ? POLL_MS : false,
  });
}

export function useUserOptions() {
  return useQuery({
    queryKey: queryKeys.userOptions,
    queryFn: admin.listUserOptions,
    staleTime: 60_000,
  });
}

// Sau mỗi thay đổi dữ liệu văn bản: làm mới mọi danh sách liên quan
export function useInvalidateDocuments() {
  const queryClient = useQueryClient();

  return () => {
    queryClient.invalidateQueries({ queryKey: ['documents'] });
    queryClient.invalidateQueries({ queryKey: ['stats'] });
    queryClient.invalidateQueries({ queryKey: queryKeys.thresholdPreviews });
  };
}

export function useDocumentMutations() {
  const invalidate = useInvalidateDocuments();

  const update = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: number;
      payload: docs.UpdatePayload;
    }) => docs.updateDocument(id, payload),
    onSuccess: invalidate,
  });
  const confirm = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: number;
      payload: docs.UpdatePayload;
    }) => docs.confirmDocument(id, payload),
    onSuccess: invalidate,
  });
  const manual = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: number;
      payload: docs.UpdatePayload;
    }) => docs.submitManualEntry(id, payload),
    onSuccess: invalidate,
  });
  const reprocess = useMutation({
    mutationFn: (id: number) => docs.reprocessDocument(id),
    onSuccess: invalidate,
  });
  const remove = useMutation({
    mutationFn: (ids: number[]) => docs.deleteDocuments(ids),
    onSuccess: invalidate,
  });
  const restore = useMutation({
    mutationFn: (ids: number[]) => docs.restoreDocuments(ids),
    onSuccess: invalidate,
  });
  const upload = useMutation({
    mutationFn: (files: File[]) => docs.uploadFiles(files),
    onSuccess: invalidate,
  });

  return { update, confirm, manual, reprocess, remove, restore, upload };
}
