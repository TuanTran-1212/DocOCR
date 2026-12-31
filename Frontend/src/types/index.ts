export type Role = 'Admin' | 'VanThu'

// 6 state: Uploaded, Ocr, Classifying, Classified, Confirmed, Failed
export type DocumentStatus =
  | 'Uploaded'
  | 'Ocr'
  | 'Classifying'
  | 'Classified'
  | 'Confirmed'
  | 'Failed'

export type DocumentType =
  | 'CongVan'
  | 'QuyetDinh'
  | 'ThongBao'
  | 'BienBan'
  // | 'HopDong'
  // | 'HoaDon'
  | 'Khac'

export type ConfidenceLevel = 'low' | 'medium' | 'high'

export type FieldSource = 'OCR' | 'Nhập tay'

export interface User {
  id: number
  email: string
  username: string
  fullName: string
  role: Role
  isLocked: boolean
  // unit: string
}

export interface DocumentField {
  key: string
  ocrValue: string // giá trị gốc do OCR đọc
  value: string // giá trị cuối sau khi người dùng sửa
  confidence: number // 0..1
  source: FieldSource
}

export type FieldKey = DocumentField['key']

export interface DocumentItem {
  id: number
  fileName: string
  fileType: 'PDF' | 'JPG' | 'PNG'
  documentType: DocumentType
  status: DocumentStatus
  confidence: number // độ tin cậy tổng của kết quả trích xuất (trung bình các trường), 0..1
  predictedType?: DocumentType | null
  uploadedById: number
  uploadedByName: string
  uploadedAt: string // timestamp
  // ocredAt: string | null
  // classifiedAt: string | null // khi đã xong core sẽ bắt đầu bắt audit log chi tiết những phần này
  // confirmedAt: string | null
  // failedAt: string | null
  isDeleted: boolean
  deletedAt: string | null
  rowVersion: number
  errorMessage: string | null
  fields: DocumentField[]
  // Toàn văn bản OCR thô, chưa qua phân loại/chuẩn hóa. Chỉ cần ở trang chi tiết.
  ocrText?: string
  previewUrl: string | null
}

export interface ClassificationRule {
  id: number
  documentType: DocumentType
  pattern: string
  isRegex: boolean
  weight: number
  position: 'Đầu văn bản' | 'Toàn văn bản'
  enabled: boolean
}

export type LlmStatus = 'ok' | 'quota_exhausted' | 'key_missing' | 'error'

// Cấu hình dự phòng AI do backend quản lý; frontend chỉ đọc và bật/tắt.
export interface LlmSettings {
  enabled: boolean
  quotaUsed: number
  quotaLimit: number
  quotaResetAt: string
  status: LlmStatus
  lastError?: string | null
}

// Ngưỡng phân loại do backend quản lý (SystemSetting classify.high / classify.medium).
export interface ConfidenceThresholds {
  classifyHigh: number
  classifyMedium: number
}

// Phân bố mức tin cậy theo một cặp ngưỡng (dùng cho xem trước, không lưu DB).
export interface ConfidencePreview {
  total: number
  low: number
  medium: number
  high: number
}

export interface AuditLogEntry {
  id: number
  at: string
  actorId?: number
  actor: string
  action: string
  entityType: string
  entityId: string // id thực thể dạng chuỗi (backend trả string)
  details?: string
}

export type StatsRangePreset = '7' | '30' | '90' | 'custom'

export interface StatsFilters {
  from: string
  to: string
  types: DocumentType[] // rỗng = tất cả
  uploaderId: string // 'all' hoặc user id dạng chuỗi (query param)
}

export interface StatsResponse {
  from: string
  to: string
  totalDocuments: number
  sampleSize: number
  accuracy: { correct: number; total: number }
  fieldCorrection: { corrected: number; total: number }
  countByType: { type: DocumentType; count: number }[]
  accuracyByType: { type: DocumentType; correct: number; total: number }[]
  correctionByField: {
    field: FieldKey
    corrected: number
    total: number
  }[]
  confidenceLevels: {
    level: ConfidenceLevel
    count: number
  }[]
}

export interface DocumentQuery {
  tab: 'active' | 'deleted'
  search: string
  type: DocumentType | 'all'
  status: DocumentStatus | 'all'
  uploaderId: string | 'all'
  confidence: ConfidenceLevel | 'all'
  fromDate: string
  toDate: string
  page: number
  pageSize: number
}

export interface UserQuery {
  page?: number
  pageSize?: number
  search?: string
  role?: Role | 'all'
  status?: 'all' | 'active' | 'blocked'
}

export interface AuditLogQuery {
  page?: number
  pageSize?: number
  action?: string | 'all'
  fromDate?: string
  toDate?: string
  actorId?: string
}

export interface Paged<T> {
  items: T[]
  total: number
}

export interface DocumentSummary {
  total: number
  confirmed: number
  awaitingReview: number
  failed: number
  processing: number
}
