import {
  ACCEPTED_MIME,
  MAX_UPLOAD_BYTES,
  PROCESSING_STATUSES,
} from '@/constants/labels';
import { FIELDS_BY_TYPE } from '@/constants/fields';
import type {
  DocumentField,
  DocumentItem,
  DocumentQuery,
  DocumentSummary,
  DocumentType,
  Paged,
} from '@/types';
import {
  computeOverallConfidence,
  getConfidenceLevel,
} from '@/utils/confidence';
import { canModifyDocument, canViewDocument } from '@/utils/permissions';
import { isWithinDateRange } from '@/utils/date';
import { normalizeForSearch } from '@/utils/text';
import { ApiError } from './errors';
import {
  addAudit,
  db,
  delay,
  findDocument,
  nextId,
  startPipeline,
} from './mockDb';
import { requireActor } from './session';

const clone = <T>(value: T): T => structuredClone(value);

// Bản danh sách không trả text OCR thô (chỉ GET /documents/{id} mới có), giống hợp đồng backend.
function toListItem(document: DocumentItem): DocumentItem {
  const item = clone(document);
  delete item.ocrText;
  return item;
}

function getFileType(mimeType: string): 'PDF' | 'PNG' | 'JPG' {
  if (mimeType === 'application/pdf') {
    return 'PDF';
  }

  if (mimeType === 'image/png') {
    return 'PNG';
  }

  return 'JPG';
}

export async function listDocuments(
  query: DocumentQuery,
): Promise<Paged<DocumentItem>> {
  await delay();
  const actor = requireActor();
  const keyword = normalizeForSearch(query.search);

  let rows = db.documents.filter(
    (document) =>
      document.isDeleted === (query.tab === 'deleted') &&
      canViewDocument(actor, document),
  );

  if (query.type !== 'all') {
    rows = rows.filter((document) => document.documentType === query.type);
  }

  if (query.status !== 'all') {
    rows = rows.filter((document) => document.status === query.status);
  }

  if (query.uploaderId !== 'all') {
    const uploaderId = Number(query.uploaderId);
    rows = rows.filter((document) => document.uploadedById === uploaderId);
  }

  // Văn bản chưa phân loại không có mức tin cậy (bảng hiển thị "—"), nên không thuộc mức nào.
  if (query.confidence !== 'all') {
    rows = rows.filter(
      (document) =>
        (document.status === 'Classified' ||
          document.status === 'Confirmed') &&
        getConfidenceLevel(document.confidence, db.settings) ===
          query.confidence,
    );
  }

  if (query.fromDate || query.toDate) {
    rows = rows.filter((document) => {
      const date =
        query.tab === 'deleted'
          ? (document.deletedAt ?? document.uploadedAt)
          : document.uploadedAt;

      return isWithinDateRange(date, query.fromDate, query.toDate);
    });
  }

  if (keyword) {
    rows = rows.filter((document) => {
      const haystack = [
        document.fileName,
        ...document.fields.map((field) => field.value),
      ].join(' ');

      return normalizeForSearch(haystack).includes(keyword);
    });
  }

  rows = [...rows].sort((left, right) =>
    right.uploadedAt.localeCompare(left.uploadedAt),
  );

  const total = rows.length;
  const start = (query.page - 1) * query.pageSize;

  return {
    items: rows.slice(start, start + query.pageSize).map(toListItem),
    total,
  };
}

export async function getDocument(documentId: number): Promise<DocumentItem> {
  await delay(200);
  const actor = requireActor();
  const document = findDocument(documentId);
  if (!canViewDocument(actor, document)) {
    throw new ApiError(403, 'Bạn không có quyền xem văn bản này.');
  }
  return clone(document);
}

//Số liệu tổng hợp cho các thẻ thống kê ở trang Kho văn bản (bỏ qua bộ lọc/tab)
export async function getDocumentSummary(): Promise<DocumentSummary> {
  await delay(150);
  const actor = requireActor();

  const activeDocuments = db.documents.filter(
    (document) => !document.isDeleted,
  );
  const reviewDocuments =
    actor.role === 'Admin'
      ? activeDocuments
      : activeDocuments.filter(
          (document) => document.uploadedById === actor.id,
        );

  return {
    total: activeDocuments.length,
    confirmed: activeDocuments.filter(
      (document) => document.status === 'Confirmed',
    ).length,
    awaitingReview: reviewDocuments.filter(
      (document) => document.status === 'Classified',
    ).length,
    failed: activeDocuments.filter((document) => document.status === 'Failed')
      .length,
    processing: activeDocuments.filter((document) =>
      PROCESSING_STATUSES.includes(document.status),
    ).length,
  };
}

// Hàng đợi rà soát: văn bản "Chờ xác nhận", chưa xóa. Backend: GET /documents?status=Classified
export async function listReviewQueue(): Promise<DocumentItem[]> {
  await delay(150);
  const actor = requireActor();

  return db.documents
    .filter(
      (document) =>
        document.status === 'Classified' &&
        !document.isDeleted &&
        canViewDocument(actor, document) &&
        (actor.role === 'Admin' || document.uploadedById === actor.id),
    )
    .sort((left, right) => right.uploadedAt.localeCompare(left.uploadedAt))
    .map(toListItem);
}

// Trạng thái một lô tệp vừa tải lên văn bản. Backend: GET /documents/{id}
export async function getDocumentsByIds(
  ids: number[],
): Promise<DocumentItem[]> {
  await delay(150);
  const actor = requireActor();

  return ids
    .map((id) => db.documents.find((document) => document.id === id))
    .filter(
      (document): document is DocumentItem =>
        !!document && !document.isDeleted && canViewDocument(actor, document),
    )
    .map(toListItem);
}

export interface UpdatePayload {
  documentType: DocumentType;
  fields: Array<Pick<DocumentField, 'key' | 'value'>>;
  rowVersion: number; //gửi kèm để backend phát hiện xung đột
}

function assertVersion(document: DocumentItem, rowVersion: number): void {
  if (document.rowVersion !== rowVersion) {
    throw new ApiError(409, 'Văn bản đã được người khác chỉnh sửa.');
  }
}

function applyFields(
  document: DocumentItem,
  documentType: DocumentType,
  values: Record<string, string>,
  source: 'OCR' | 'Nhập tay',
): void {
  document.documentType = documentType;
  document.fields = FIELDS_BY_TYPE[documentType].map((config) => {
    const existingField = document.fields.find(
      (field) => field.key === config.key,
    );
    const value = values[config.key] ?? '';
    const previousValue = existingField?.value ?? '';
    const isEmpty = value.trim() === '';
    const changed = value.trim() !== previousValue.trim();

    return {
      key: config.key,
      ocrValue: existingField?.ocrValue ?? '', // giữ giá trị OCR gốc
      value,
      // Người dùng sửa tay thì trường được coi là chắc chắn; xóa trắng thì 0.
      confidence: isEmpty ? 0 : changed ? 1 : (existingField?.confidence ?? 1),
      source:
        source === 'Nhập tay' ? 'Nhập tay' : (existingField?.source ?? 'OCR'),
    };
  });

  document.confidence = computeOverallConfidence(
    document.fields,
    documentType,
  );
}

export async function updateDocument(
  documentId: number,
  payload: UpdatePayload,
): Promise<DocumentItem> {
  await delay();
  const actor = requireActor();
  const document = findDocument(documentId);
  if (!canModifyDocument(actor, document)) {
    throw new ApiError(403, 'Bạn không có quyền chỉnh sửa văn bản này.');
  }
  if (document.isDeleted) {
    throw new ApiError(404, 'Văn bản đã bị xóa.');
  }

  assertVersion(document, payload.rowVersion);

  const values = Object.fromEntries(
    payload.fields.map((field) => [field.key, field.value]),
  );
  applyFields(document, payload.documentType, values, 'OCR');
  document.rowVersion += 1;
  addAudit(
    'Chỉnh sửa văn bản',
    'Document',
    documentId,
    `Chỉnh sửa “${document.fileName}”`,
  );

  return clone(document);
}

export async function confirmDocument(
  documentId: number,
  payload: UpdatePayload,
): Promise<DocumentItem> {
  await delay();
  const actor = requireActor();
  const document = findDocument(documentId);
  if (!canModifyDocument(actor, document)) {
    throw new ApiError(403, 'Bạn không có quyền chỉnh sửa văn bản này.');
  }
  if (document.isDeleted) {
    throw new ApiError(404, 'Văn bản đã bị xóa.');
  }

  assertVersion(document, payload.rowVersion);

  const values = Object.fromEntries(
    payload.fields.map((field) => [field.key, field.value]),
  );
  applyFields(document, payload.documentType, values, 'OCR');
  document.status = 'Confirmed';
  document.rowVersion += 1;
  addAudit(
    'Xác nhận văn bản',
    'Document',
    documentId,
    `Xác nhận “${document.fileName}”`,
  );

  return clone(document);
}

//nhập tay khi OCR lỗi
export async function submitManualEntry(
  documentId: number,
  payload: UpdatePayload,
): Promise<DocumentItem> {
  await delay();
  const actor = requireActor();
  const document = findDocument(documentId);
  if (!canModifyDocument(actor, document)) {
    throw new ApiError(403, 'Bạn không có quyền chỉnh sửa văn bản này.');
  }
  assertVersion(document, payload.rowVersion);

  const values = Object.fromEntries(
    payload.fields.map((field) => [field.key, field.value]),
  );
  document.fields = [];
  applyFields(document, payload.documentType, values, 'Nhập tay');
  document.predictedType = null;
  document.status = 'Classified';
  document.errorMessage = null;
  // applyFields đã tính lại overall từ các trường vừa nhập.
  document.rowVersion += 1;
  addAudit(
    'Nhập tay văn bản',
    'Document',
    documentId,
    `Nhập tay “${document.fileName}”`,
  );

  return clone(document);
}

export async function reprocessDocument(documentId: number): Promise<void> {
  await delay(200);
  const actor = requireActor();
  const document = findDocument(documentId);
  if (!canModifyDocument(actor, document)) {
    throw new ApiError(403, 'Bạn không có quyền chạy lại OCR văn bản này.');
  }
  document.status = 'Uploaded';
  document.errorMessage = null;
  document.ocrText = '';
  document.rowVersion += 1;
  addAudit(
    'Chạy lại OCR',
    'Document',
    documentId,
    `Chạy lại OCR “${document.fileName}”`,
  );
  startPipeline(documentId);
}

export interface BulkResult {
  done: number[];
  denied: number[];
}

// Xóa mềm: KHÔNG đổi Status; nếu một ID không được phép, từ chối cả lô bằng 403
export async function deleteDocuments(ids: number[]): Promise<BulkResult> {
  await delay();
  const actor = requireActor();
  const documents = ids.map((documentId) => findDocument(documentId));

  if (documents.some((document) => !canModifyDocument(actor, document))) {
    throw new ApiError(403, 'Bạn không có quyền xóa một hoặc nhiều văn bản.');
  }

  for (const document of documents) {
    document.isDeleted = true;
    document.deletedAt = new Date().toISOString();
    document.rowVersion += 1;
    addAudit(
      'Xóa mềm văn bản',
      'Document',
      document.id,
      `Xóa mềm “${document.fileName}”`,
    );
  }

  return { done: documents.map((document) => document.id), denied: [] };
}

// Nếu một ID không được phép, từ chối cả lô bằng 403, không khôi phục một phần
export async function restoreDocuments(ids: number[]): Promise<BulkResult> {
  await delay();
  const actor = requireActor();
  const documents = ids.map((documentId) => findDocument(documentId));

  if (documents.some((document) => !canModifyDocument(actor, document))) {
    throw new ApiError(
      403,
      'Bạn không có quyền khôi phục một hoặc nhiều văn bản.',
    );
  }

  for (const document of documents) {
    document.isDeleted = false;
    document.deletedAt = null;
    document.rowVersion += 1;
    addAudit(
      'Khôi phục văn bản',
      'Document',
      document.id,
      `Khôi phục “${document.fileName}”`,
    );
  }

  return { done: documents.map((document) => document.id), denied: [] };
}

export interface UploadRejection {
  fileName: string;
  reason: string;
}

export function validateFile(file: File): string | null {
  if (!ACCEPTED_MIME.includes(file.type)) {
    return 'Định dạng không hỗ trợ (chỉ JPG, PNG, PDF).';
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    return 'Tệp vượt quá 25 MB.';
  }

  return null;
}

export async function uploadFiles(
  files: File[],
): Promise<{ created: DocumentItem[]; rejected: UploadRejection[] }> {
  await delay(500);
  const actor = requireActor();
  const created: DocumentItem[] = [];
  const rejected: UploadRejection[] = [];

  for (const file of files) {
    const reason = validateFile(file);

    if (reason) {
      rejected.push({ fileName: file.name, reason });
      continue;
    }

    const documentId = nextId();
    const document: DocumentItem = {
      id: documentId,
      fileName: file.name,
      fileType: getFileType(file.type),
      documentType: 'Khac',
      status: 'Uploaded',
      confidence: 0,
      predictedType: null,
      uploadedById: actor.id,
      uploadedByName: actor.fullName,
      uploadedAt: new Date().toISOString(),
      isDeleted: false,
      deletedAt: null,
      rowVersion: 1,
      errorMessage: null,
      fields: [],
      ocrText: '',
      previewUrl: file.type.startsWith('image/')
        ? URL.createObjectURL(file)
        : null,
    };

    db.documents.unshift(document);
    addAudit(
      'Tải lên văn bản',
      'Document',
      documentId,
      `Tải lên “${document.fileName}”`,
    );
    startPipeline(documentId);
    created.push(clone(document));
  }

  return { created, rejected };
}
