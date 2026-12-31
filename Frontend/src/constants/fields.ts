import type { DocumentType } from '@/types';

export interface FieldConfig {
  key: string;
  label: string;
  multiline?: boolean;
  kind?: 'date';
}

const COMMON: FieldConfig[] = [
  { key: 'soKyHieu', label: 'Số / ký hiệu' },
  { key: 'ngayBanHanh', kind: 'date', label: 'Ngày ban hành' },
  { key: 'coQuanBanHanh', label: 'Cơ quan ban hành' },
  { key: 'trichYeu', label: 'Trích yếu', multiline: true },
];

export const FIELDS_BY_TYPE: Record<DocumentType, FieldConfig[]> = {
  CongVan: COMMON,
  QuyetDinh: COMMON,
  ThongBao: COMMON,
  BienBan: COMMON,
  // HopDong: [
  //   { key: 'soHopDong', label: 'Số hợp đồng' },
  //   { key: 'ngayKy', kind: 'date', label: 'Ngày ký' },
  //   { key: 'benA', label: 'Bên A' },
  //   { key: 'benB', label: 'Bên B' },
  //   { key: 'giaTri', label: 'Giá trị hợp đồng' },
  // ],
  // HoaDon: [
  //   { key: 'soHoaDon', label: 'Số hóa đơn' },
  //   { key: 'kyHieu', label: 'Ký hiệu' },
  //   { key: 'noiBan', label: 'Nơi bán' },
  //   { key: 'maSoThue', label: 'Mã số thuế' },
  //   { key: 'ngay', kind: 'date', label: 'Ngày' },
  //   { key: 'tongTien', label: 'Tổng thanh toán' },
  // ],
  Khac: COMMON,
};
