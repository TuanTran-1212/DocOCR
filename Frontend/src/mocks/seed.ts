import { FIELDS_BY_TYPE } from '@/constants/fields'
import { TYPE_LABEL } from '@/constants/labels'
import { computeOverallConfidence } from '@/utils/confidence'
import type {
  AuditLogEntry,
  ClassificationRule,
  DocumentField,
  DocumentItem,
  DocumentStatus,
  DocumentType,
  User,
} from '@/types'

export const SEED_USERS: Array<User & { password: string }> = [
  { id: 1, email: 'admin@gmail.com', username: 'admin', password: 'admin123', fullName: 'Nguyễn Quản Trị', role: 'Admin', isLocked: false },
  { id: 2, email: 'vanthu1@gmail.com', username: 'vanthu1', password: '123456', fullName: 'Trần Thị Văn Thư', role: 'VanThu', isLocked: false},
  { id: 3, email: 'vanthu2@gmail.com', username: 'vanthu2', password: '123456', fullName: 'Lê Văn Hai', role: 'VanThu', isLocked: false },
  { id: 4, email: 'vanthu3@gmail.com', username: 'vanthu3', password: '123456', fullName: 'Phạm Thị Ba', role: 'VanThu', isLocked: true },
]

const SAMPLE_VALUES: Record<string, string[]> = {
  soKyHieu: ['125/QĐ-UBND', '48/CV-VP', '09/TB-UBND', '12/BB-HC', '230/QĐ-UBND'],
  ngayBanHanh: ['12/03/2026', '28/04/2026', '05/06/2026', '19/07/2026', '02/09/2026'],
  coQuanBanHanh: ['Cơ quan mẫu An Bình', 'UBND phường An Bình', 'Văn phòng Cơ quan mẫu An Bình'],
  trichYeu: [
    'Về việc phê duyệt kế hoạch công tác quý III',
    'V/v đề nghị báo cáo số liệu thống kê',
    'Thông báo lịch nghỉ lễ Quốc khánh',
    'Biên bản họp giao ban tháng 8',
  ],
  soHopDong: ['HD-2026/014', 'HD-2026/027'],
  ngayKy: ['15/05/2026', '03/08/2026'],
  benA: ['Cơ quan mẫu An Bình'],
  benB: ['Công ty TNHH Thiết bị Minh Phát', 'Công ty CP Dịch vụ Hòa Bình'],
  giaTri: ['120.000.000 VND', '45.500.000 VND'],
  soHoaDon: ['0001245', '0003310'],
  kyHieu: ['1C26TAA', '1C26TBB'],
  noiBan: ['Cửa hàng văn phòng phẩm Thanh Tâm', 'Công ty TNHH Điện máy Hưng Thịnh'],
  maSoThue: ['0312345678', '0109876543'],
  ngay: ['10/09/2026', '22/09/2026'],
  tongTien: ['2.350.000 VND', '18.900.000 VND'],
}

function pick(list: string[], i: number): string {
  return list[i % list.length]
}

export function makeFields(
  type: DocumentType,
  seedIndex: number,
  lowConfidence = false,
  baseConfidence = 0.9,
): DocumentField[] {
  return FIELDS_BY_TYPE[type].map((cfg, idx) => {
    const v = pick(SAMPLE_VALUES[cfg.key] ?? ['—'], seedIndex + idx)
    // Với văn bản chất lượng thấp, mọi trường đều thấp để overall rơi vào mức "Thấp".
    const conf = lowConfidence
      ? 0.38 + (idx % 4) * 0.04
      : baseConfidence - 0.04 + ((seedIndex + idx) % 5) * 0.02
    return {
      key: cfg.key,
      ocrValue: v,
      value: v,
      confidence: Math.min(Math.max(conf, 0), 0.99),
      source: 'OCR' as const,
    }
  })
}

// Văn bản thô mô phỏng kết quả OCR: chỉ là text đọc được, chưa phân loại/chuẩn hóa.
export function makeOcrText(
  type: DocumentType,
  fields: DocumentField[],
  fileName: string,
): string {
  const lines = [
    'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM',
    'Độc lập - Tự do - Hạnh phúc',
    '--------------------------------',
    '',
    TYPE_LABEL[type].toUpperCase(),
    '',
  ]

  for (const config of FIELDS_BY_TYPE[type]) {
    const field = fields.find((item) => item.key === config.key)
    lines.push(`${config.label}: ${field?.ocrValue ?? ''}`)
  }

  lines.push('', `Nguồn: ${fileName}`)
  return lines.join('\n')
}

interface SeedSpec {
  name: string
  type: DocumentType
  status: DocumentStatus
  conf: number // gợi ý chất lượng: < 0.6 sẽ sinh trường confidence thấp
  owner: number // user id
  daysAgo: number
  deleted?: boolean
  error?: string
}

const SPECS: SeedSpec[] = [
  { name: 'quyet-dinh-125.pdf', type: 'QuyetDinh', status: 'Classified', conf: 0.94, owner: 2, daysAgo: 0 },
  { name: 'cong-van-48.jpg', type: 'CongVan', status: 'Classified', conf: 0.71, owner: 2, daysAgo: 0 },
  { name: 'thong-bao-nghi-le.pdf', type: 'ThongBao', status: 'Classified', conf: 0.9, owner: 3, daysAgo: 1 },
  { name: 'bien-ban-giao-ban.png', type: 'BienBan', status: 'Classified', conf: 0.58, owner: 3, daysAgo: 1 },
  // { name: 'hop-dong-minh-phat.pdf', type: 'HopDong', status: 'Classified', conf: 0.87, owner: 2, daysAgo: 2 },
  // { name: 'hoa-don-thanh-tam.jpg', type: 'HoaDon', status: 'Classified', conf: 0.82, owner: 2, daysAgo: 2 },
  { name: 'quyet-dinh-230.pdf', type: 'QuyetDinh', status: 'Confirmed', conf: 0.96, owner: 2, daysAgo: 3 },
  { name: 'cong-van-51.pdf', type: 'CongVan', status: 'Confirmed', conf: 0.91, owner: 3, daysAgo: 3 },
  { name: 'thong-bao-hop.pdf', type: 'ThongBao', status: 'Confirmed', conf: 0.93, owner: 2, daysAgo: 4 },
  { name: 'bien-ban-kiem-ke.jpg', type: 'BienBan', status: 'Confirmed', conf: 0.88, owner: 3, daysAgo: 5 },
  // { name: 'hop-dong-hoa-binh.pdf', type: 'HopDong', status: 'Confirmed', conf: 0.9, owner: 2, daysAgo: 6 },
  // { name: 'hoa-don-hung-thinh.png', type: 'HoaDon', status: 'Confirmed', conf: 0.86, owner: 3, daysAgo: 7 },
  { name: 'ke-hoach-quy-3.pdf', type: 'Khac', status: 'Confirmed', conf: 0.42, owner: 2, daysAgo: 8 },
  { name: 'giay-moi-hop.jpg', type: 'Khac', status: 'Classified', conf: 0.38, owner: 3, daysAgo: 1 },
  { name: 'scan-mo-001.jpg', type: 'Khac', status: 'Failed', conf: 0, owner: 2, daysAgo: 0, error: 'Không đọc được chữ: ảnh quá mờ hoặc bị nghiêng.' },
  { name: 'scan-loi-002.png', type: 'Khac', status: 'Failed', conf: 0, owner: 3, daysAgo: 1, error: 'Hết thời gian chờ OCR (quá 120 giây).' },
  { name: 'dang-xu-ly-01.pdf', type: 'Khac', status: 'Ocr', conf: 0, owner: 2, daysAgo: 0 },
  { name: 'cho-xu-ly-02.pdf', type: 'Khac', status: 'Uploaded', conf: 0, owner: 3, daysAgo: 0 },
  { name: 'cong-van-cu-12.pdf', type: 'CongVan', status: 'Confirmed', conf: 0.9, owner: 2, daysAgo: 12, deleted: true },
  { name: 'thong-bao-cu-03.jpg', type: 'ThongBao', status: 'Classified', conf: 0.8, owner: 3, daysAgo: 10, deleted: true },
]

export function buildSeedDocuments(userNameById: (id: number) => string): DocumentItem[] {
  const now = Date.now()
  return SPECS.map((s, i) => {
    const hasFields = s.status === 'Classified' || s.status === 'Confirmed'
    const fields = hasFields
      ? makeFields(s.type, i, s.conf < 0.6, s.conf)
      : []
    return {
      id: i + 1,
      fileName: s.name,
      fileType: s.name.endsWith('.pdf') ? 'PDF' : s.name.endsWith('.png') ? 'PNG' : 'JPG',
      documentType: s.type,
      status: s.status,
      // `conf` trong SPECS chỉ là gợi ý chất lượng để sinh trường; overall luôn tính từ trường.
      confidence: hasFields ? computeOverallConfidence(fields, s.type) : 0,
      predictedType: hasFields ? s.type : null,
      uploadedById: s.owner,
      uploadedByName: userNameById(s.owner),
      uploadedAt: new Date(now - s.daysAgo * 86_400_000 - i * 1_800_000).toISOString(),
      isDeleted: !!s.deleted,
      deletedAt: s.deleted ? new Date(now - 86_400_000).toISOString() : null,
      rowVersion: 1,
      errorMessage: s.error ?? null,
      fields,
      ocrText: hasFields ? makeOcrText(s.type, fields, s.name) : '',
      previewUrl: null,
    }
  })
}

export const SEED_RULES: ClassificationRule[] = [
  { id: 1, documentType: 'QuyetDinh', pattern: 'QUYẾT ĐỊNH', isRegex: false, weight: 5, position: 'Đầu văn bản', enabled: true },
  { id: 2, documentType: 'ThongBao', pattern: 'THÔNG BÁO', isRegex: false, weight: 5, position: 'Đầu văn bản', enabled: true },
  { id: 3, documentType: 'BienBan', pattern: 'BIÊN BẢN', isRegex: false, weight: 5, position: 'Đầu văn bản', enabled: true },
  // { id: 4, documentType: 'HopDong', pattern: 'HỢP ĐỒNG', isRegex: false, weight: 5, position: 'Đầu văn bản', enabled: true },
  { id: 5, documentType: 'CongVan', pattern: '^V/v\\b', isRegex: true, weight: 3, position: 'Đầu văn bản', enabled: true },
  { id: 6, documentType: 'CongVan', pattern: 'Kính gửi', isRegex: false, weight: 2, position: 'Đầu văn bản', enabled: true },
  // { id: 7, documentType: 'HoaDon', pattern: 'Thành tiền', isRegex: false, weight: 3, position: 'Toàn văn bản', enabled: true },
  // { id: 8, documentType: 'HoaDon', pattern: 'Mã số thuế', isRegex: false, weight: 2, position: 'Toàn văn bản', enabled: false },
]

export function buildSeedAudit(): AuditLogEntry[] {
  const now = Date.now()
  const rows: Array<[number, string, string, string, string, string]> = [
    [2, 'Trần Thị Văn Thư', 'Tải lên văn bản', 'Document', '1', 'Tải lên “quyet-dinh-125.pdf”'],
    [2, 'Trần Thị Văn Thư', 'Xác nhận văn bản', 'Document', '7', 'Xác nhận “thong-bao-hop.pdf”'],
    [3, 'Lê Văn Hai', 'Chỉnh sửa văn bản', 'Document', '8', 'Chỉnh sửa “bien-ban-kiem-ke.jpg”'],
    [1, 'Nguyễn Quản Trị', 'Khóa tài khoản', 'User', '4', 'Khóa tài khoản Phạm Thị Ba'],
    [3, 'Lê Văn Hai', 'Xóa mềm văn bản', 'Document', '16', 'Xóa mềm “thong-bao-cu-03.jpg”'],
    [1, 'Nguyễn Quản Trị', 'Sửa quy tắc phân loại', 'Rule', '6', 'Bật quy tắc “Kính gửi” (Công văn)'],
    [2, 'Trần Thị Văn Thư', 'Chạy lại OCR', 'Document', '15', 'Chạy lại OCR “cong-van-cu-12.pdf”'],
  ]
  return rows.map(
    ([actorId, actor, action, entityType, entityId, details], i) => ({
      id: i + 1,
      at: new Date(now - i * 5_400_000).toISOString(),
      actorId,
      actor,
      action,
      entityType,
      entityId,
      details,
    }),
  )
}
