import type { ConfidenceLevel, DocumentStatus, DocumentType, Role } from '@/types'

// Nhãn tiếng Việt cho enum. Đổi chữ ở ĐÂY, không đổi tùm lum trong component.
export const STATUS_LABEL: Record<DocumentStatus, string> = {
  Uploaded: 'Chờ xử lý',
  Ocr: 'Đang OCR',
  Classifying: 'Đang phân loại',
  Classified: 'Chờ xác nhận',
  Confirmed: 'Đã xác nhận',
  Failed: 'Lỗi',
}

export const STATUS_ORDER: DocumentStatus[] = [
  'Uploaded',
  'Ocr',
  'Classifying',
  'Classified',
  'Confirmed',
  'Failed',
]

// Trạng thái "đang xử lý" (dùng cho polling và bộ lọc "Đang xử lý")
export const PROCESSING_STATUSES: DocumentStatus[] = [
  'Uploaded',
  'Ocr',
  'Classifying',
]

export const TYPE_LABEL: Record<DocumentType, string> = {
  CongVan: 'Công văn',
  QuyetDinh: 'Quyết định',
  ThongBao: 'Thông báo',
  BienBan: 'Biên bản',
  // HopDong: 'Hợp đồng',
  // HoaDon: 'Hóa đơn / biên lai',
  Khac: 'Khác',
}

export const TYPE_ORDER: DocumentType[] = [
  'CongVan',
  'QuyetDinh',
  'ThongBao',
  'BienBan',
  // 'HopDong',
  // 'HoaDon',
  'Khac',
]

export const CONFIDENCE_LABEL: Record<ConfidenceLevel, string> = {
  low: 'Thấp',
  medium: 'Trung bình',
  high: 'Cao',
}

// Thứ tự hiển thị mức tin cậy ở mọi nơi: thấp → cao.
export const CONFIDENCE_ORDER: ConfidenceLevel[] = ['low', 'medium', 'high']

export const ROLE_LABEL: Record<Role, string> = {
  Admin: 'Quản trị viên',
  VanThu: 'Văn thư',
}

// Giới hạn upload
export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024
export const ACCEPTED_MIME = ['image/jpeg', 'image/png', 'application/pdf']
