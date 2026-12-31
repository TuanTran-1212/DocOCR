import {
  buildSeedAudit,
  buildSeedDocuments,
  makeFields,
  makeOcrText,
  SEED_RULES,
  SEED_USERS,
} from '@/mocks/seed';
import {
  computeOverallConfidence,
  DEFAULT_CONFIDENCE_THRESHOLDS,
} from '@/utils/confidence';
import type {
  AuditLogEntry,
  ClassificationRule,
  ConfidenceThresholds,
  DocumentItem,
  DocumentStatus,
  DocumentType,
  LlmSettings,
  User,
} from '@/types';
import { ApiError } from './errors';

/**
 * CHỈ các file trong thư mục services/ được dùng nó.
 * Backend: thay thân các hàm trong *Service.ts bằng axios,
 * giữ nguyên tên hàm và kiểu trả về thì component/hook không phải sửa.
 * Dữ liệu mất khi tải lại trang.
 */

type StoredUser = User & { password: string };

export const db = {
  users: SEED_USERS.map((user) => ({ ...user })) as StoredUser[],
  documents: [] as DocumentItem[],
  rules: SEED_RULES.map((rule) => ({ ...rule })) as ClassificationRule[],
  // Nguồn ngưỡng duy nhất của mock; backend tương ứng SystemSetting classify.high / classify.medium.
  settings: { ...DEFAULT_CONFIDENCE_THRESHOLDS } as ConfidenceThresholds,
  llmSettings: {
    enabled: false,
    quotaUsed: 12,
    quotaLimit: 200,
    quotaResetAt: new Date(Date.now() + 86_400_000).toISOString(),
    status: 'ok',
    lastError: null,
  } as LlmSettings,
  audit: buildSeedAudit() as AuditLogEntry[],
  // Mô phỏng người đang đăng nhập (backend: JWT decode ra userId, gọi GET /users/{id} để lấy thông tin).
  actor: null as User | null,
  sequence: 100,
};

db.documents = buildSeedDocuments(
  (userId) =>
    db.users.find((user) => user.id === userId)?.fullName ?? String(userId),
);

export const delay = (milliseconds = 350) =>
  new Promise<void>((resolve) => setTimeout(resolve, milliseconds));

export function nextId(): number {
  db.sequence += 1;
  return db.sequence;
}

export function addAudit(
  action: string,
  entityType: string,
  entityId: string | number,
  details?: string,
): void {
  const actor = db.actor;

  db.audit.unshift({
    id: nextId(),
    at: new Date().toISOString(),
    actorId: actor?.id,
    actor: actor?.fullName ?? 'Hệ thống',
    action,
    entityType,
    entityId: String(entityId),
    details,
  });
}

export function findDocument(documentId: number): DocumentItem {
  const document = db.documents.find((item) => item.id === documentId);

  if (!document) {
    throw new ApiError(404, 'Không tìm thấy văn bản.');
  }

  return document;
}

// Mô phỏng pipeline OCR
function setStatusIf(
  documentId: number,
  from: DocumentStatus,
  to: DocumentStatus,
): boolean {
  const document = db.documents.find((item) => item.id === documentId);

  if (!document || document.status !== from) {
    return false;
  }

  document.status = to;
  document.rowVersion += 1;
  return true;
}

function guessType(fileName: string): DocumentType {
  const normalizedFileName = fileName.toLowerCase();

  if (normalizedFileName.includes('quyet')) {
    return 'QuyetDinh';
  }

  if (
    normalizedFileName.includes('cong-van') ||
    normalizedFileName.includes('congvan')
  ) {
    return 'CongVan';
  }

  if (normalizedFileName.includes('thong-bao')) {
    return 'ThongBao';
  }

  if (normalizedFileName.includes('bien-ban')) {
    return 'BienBan';
  }

  return 'Khac';
}

// Tệp chứa "lỗi" hoặc "Mờ" -> OCR thất bại, để thử màn "Lỗi OCR".
function willFail(fileName: string): boolean {
  const normalizedFileName = fileName.toLowerCase();
  return (
    normalizedFileName.includes('loi') || normalizedFileName.includes('-mo')
  );
}

export function startPipeline(documentId: number): void {
  setTimeout(() => {
    setStatusIf(documentId, 'Uploaded', 'Ocr');
  }, 1500);

  setTimeout(() => {
    const document = db.documents.find((item) => item.id === documentId);

    if (!document || document.status !== 'Ocr') {
      return;
    }

    if (willFail(document.fileName)) {
      document.status = 'Failed';
      document.errorMessage = 'Không đọc được chữ: ảnh quá mờ hoặc bị nghiêng.';
      document.rowVersion += 1;
      return;
    }

    // OCR xong: đã có text thô và các trường đọc được, chuyển sang phân loại.
    const documentType = guessType(document.fileName);
    const seedIndex = documentId;
    document.predictedType = documentType;
    document.documentType = documentType;
    document.fields = makeFields(
      documentType,
      seedIndex,
      documentType === 'Khac',
    );
    document.ocrText = makeOcrText(
      documentType,
      document.fields,
      document.fileName,
    );
    document.status = 'Classifying';
    document.rowVersion += 1;
  }, 3500);

  setTimeout(() => {
    const document = db.documents.find((item) => item.id === documentId);

    if (!document || document.status !== 'Classifying') {
      return;
    }

    document.confidence = computeOverallConfidence(
      document.fields,
      document.documentType,
    );
    document.status = 'Classified';
    document.rowVersion += 1;
  }, 5500);
}

// Các văn bản seed đang "Chờ xử lý"/"Đang OCR" cũng chạy tiếp để thấy polling hoạt động.
db.documents
  .filter(
    (document) =>
      (document.status === 'Uploaded' || document.status === 'Ocr') &&
      !document.isDeleted,
  )
  .forEach((document) => startPipeline(document.id));
