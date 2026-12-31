# Văn thư số — giao diện React

Frontend cho hệ thống tiếp nhận, phân loại và quản lý văn bản tự động bằng OCR.

> **Trạng thái:** hiện chạy hoàn toàn bằng dữ liệu giả trong bộ nhớ (`src/services/mockDb.ts`).
> Chưa có backend. Dữ liệu mất khi tải lại trang; chỉ phiên đăng nhập được giữ.

## Yêu cầu

- Node **20.19+** hoặc **22.12+** (Vite 8). Kiểm tra bằng `node -v`.

## Cài đặt và chạy

```bash
npm install
npm run dev
```

Mở địa chỉ Vite in ra (thường http://localhost:5173).

Nếu PowerShell báo "running scripts is disabled", dùng Command Prompt hoặc chạy:

```powershell
Set-ExecutionPolicy RemoteSigned -Scope CurrentUser
```

### Lệnh khác

| Lệnh | Mô tả |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` | `tsc --noEmit` rồi `vite build` |
| `npm run preview` | Xem bản build |
| `npm run typecheck` | Kiểm tra TypeScript |
| `npm run lint` | Kiểm tra bằng oxlint |
| `npm run lint:fix` | Tự sửa lỗi lint |

Không có test runner. Cách kiểm tra: `npm run typecheck && npm run lint`, sau đó thử tay.

## Cấu trúc `src/`

```
src/
├── assets/          # Ảnh, font, logo (hiện chưa có)
├── components/
│   ├── ui/          # Button, Field, Modal, Table, Pagination, FilterBar…
│   ├── domain/      # Badges, DocumentTable, PreviewPane, ReviewForm, FileDropzone…
│   ├── chart/       # Biểu đồ trang Thống kê
│   ├── data/        # DataState (loading / error / empty)
│   └── old/         # Bản cũ không dùng — nên xóa
├── constants/       # Nhãn enum, cấu hình trường, giới hạn upload
├── contexts/        # AuthContext, ToastContext
├── hooks/           # useDocuments, useAdmin, useStats, useSearch…
├── layouts/         # AppLayout
├── mocks/           # Dữ liệu mẫu (chỉ dùng cho mock)
├── pages/           # Login, Documents, Upload, Review, admin/*
├── routes/          # Route + guard
├── services/        # authService, documentService, adminService, statsService, mockDb…
├── types/           # Toàn bộ type/interface dùng chung
└── utils/           # cn, date, text, confidence, permissions
```

Luồng dữ liệu: **component → hook → service → mockDb**. Component không gọi `mockDb`/`axios`
trực tiếp. Khi có backend, chỉ thay thân hàm trong `services/*Service.ts`, giữ nguyên tên hàm và
kiểu trả về.

## Cấu hình môi trường

Sao chép `.env.example` thành `.env` và chỉnh URL backend:

```dotenv
VITE_API_BASE_URL=http://localhost:8080/api
```

## Tài khoản demo

| Tên đăng nhập | Mật khẩu | Vai trò |
|---|---|---|
| `admin` | `admin123` | Quản trị viên |
| `vanthu1` | `123456` | Văn thư |
| `vanthu2` | `123456` | Văn thư |
| `vanthu3` | `123456` | Văn thư — **đã khóa** (thử thông báo) |

## Tài liệu

- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — kiến trúc, luồng, bản đồ file, trùng lặp.
- [`docs/Backend.md`](docs/Backend.md) — hợp đồng API và các điểm backend phải sửa.
- [`docs/Frontend.md`](docs/Frontend.md) — checklist xóa mock sau khi nối backend.
- [`docs/REFACTOR.md`](docs/REFACTOR.md) — nợ kỹ thuật đã biết.
- [`docs/AGENTS.md`](docs/AGENTS.md) — quy ước làm việc trong repo.
