import { ROLE_LABEL, TYPE_LABEL } from '@/constants/labels';
import type {
  AuditLogEntry,
  ClassificationRule,
  ConfidencePreview,
  ConfidenceThresholds,
  LlmSettings,
  Paged,
  Role,
  User,
  AuditLogQuery,
  UserQuery,
} from '@/types';
import {
  countConfidenceLevels,
  formatPercent,
  isValidThresholds,
} from '@/utils/confidence';
import { isWithinDateRange } from '@/utils/date';
import { ApiError } from './errors';
import { addAudit, db, delay, nextId } from './mockDb';
import { requireActor, requireAdmin } from './session';
import { toPublicUser } from './userMapper';

const clone = <T>(value: T): T => structuredClone(value);
// User
export async function listUserOptions(): Promise<
  Array<Pick<User, 'id' | 'fullName' | 'email'>>
> {
  await delay(150);
  requireActor();

  return db.users.map((user) => ({
    id: user.id,
    fullName: user.fullName,
    email: user.email,
  }));
}

export async function listUsers(query: UserQuery = {}): Promise<Paged<User>> {
  await delay();
  requireAdmin();

  const { page = 1, pageSize = 10, search, role, status } = query;

  let rows = db.users.map(toPublicUser);

  const term = (search ?? '').trim().toLowerCase();
  if (term) {
    rows = rows.filter(
      (user) =>
        user.username.toLowerCase().includes(term) ||
        user.fullName.toLowerCase().includes(term) ||
        user.email.toLowerCase().includes(term),
    );
  }
  if (role && role !== 'all') {
    rows = rows.filter((user) => user.role === role);
  }
  if (status && status !== 'all') {
    const locked = status === 'blocked';
    rows = rows.filter((user) => user.isLocked === locked);
  }

  const total = rows.length;
  const items = rows.slice((page - 1) * pageSize, page * pageSize);
  return { items, total };
}

export interface NewUserInput {
  username: string;
  email: string;
  fullName: string;
  role: Role;
  // unit: string;
  password: string;
}

export async function createUser(input: NewUserInput): Promise<User> {
  await delay();
  requireAdmin();

  const username = input.username.trim();
  const email = input.email.trim();

  if (db.users.some((user) => user.username === username)) {
    throw new ApiError(400, 'Tên đăng nhập đã tồn tại.');
  }

  if (
    db.users.some((user) => user.email.toLowerCase() === email.toLowerCase())
  ) {
    throw new ApiError(400, 'Email đã được sử dụng.');
  }

  // BACKEND: hash mật khẩu; nên gửi email mời/thiết lập mật khẩu lần đầu.
  const user = {
    ...input,
    username,
    email,
    id: nextId(),
    isLocked: false,
  };

  db.users.push(user);
  addAudit(
    'Tạo tài khoản',
    'User',
    user.id,
    `Tạo tài khoản ${user.username} (${ROLE_LABEL[user.role]})`,
  );

  return toPublicUser(user);
}

export interface UpdateUserInput {
  username: string;
  email: string;
  fullName: string;
  role: Role;
  // unit: string;
}

export async function updateUser(
  userId: number,
  input: UpdateUserInput,
): Promise<User> {
  await delay();
  const actor = requireAdmin();
  const user = db.users.find((account) => account.id === userId);

  if (!user) {
    throw new ApiError(404, 'Không tìm thấy người dùng.');
  }

  const username = input.username.trim();
  const email = input.email.trim();

  if (!username || !email) {
    throw new ApiError(400, 'Tên đăng nhập và email không được để trống.');
  }

  if (actor.id === userId && input.role !== 'Admin') {
    throw new ApiError(400, 'Không thể tự đổi vai trò của chính mình.');
  }

  if (
    db.users.some(
      (account) => account.id !== userId && account.username === username,
    )
  ) {
    throw new ApiError(400, 'Tên đăng nhập đã tồn tại.');
  }

  if (
    db.users.some(
      (account) =>
        account.id !== userId &&
        account.email.toLowerCase() === email.toLowerCase(),
    )
  ) {
    throw new ApiError(400, 'Email đã được sử dụng.');
  }

  // BACKEND: server tự kiểm tra quyền; đổi email/vai trò cần re-auth/MFA,
  // thông báo email cũ, thu hồi phiên và ghi audit.
  user.username = username;
  user.email = email;
  user.fullName = input.fullName.trim();
  user.role = input.role;
  // user.unit = input.unit.trim();

  if (actor.id === userId) {
    db.actor = toPublicUser(user);
  }

  addAudit(
    'Cập nhật người dùng',
    'User',
    userId,
    `Cập nhật ${user.fullName} (${user.username})`,
  );

  return toPublicUser(user);
}

export async function requestPasswordReset(userId: number): Promise<void> {
  await delay();
  requireAdmin();

  const user = db.users.find((account) => account.id === userId);
  if (!user) {
    throw new ApiError(404, 'Không tìm thấy người dùng.');
  }

  // BACKEND: POST /users/{id}/password-reset
  // - tạo token dùng một lần, hết hạn 15–30 phút
  // - gửi email/SMS, rate limit theo user/IP
  // - không trả token/mật khẩu trong response; audit + thông báo cho user
  addAudit(
    'Yêu cầu đặt lại mật khẩu',
    'User',
    userId,
    `Gửi yêu cầu đặt lại mật khẩu cho ${user.fullName}`,
  );
}

export async function setUserLocked(
  userId: number,
  locked: boolean,
): Promise<void> {
  await delay();
  const actor = requireAdmin();

  if (actor.id === userId) {
    throw new ApiError(400, 'Không thể tự khóa tài khoản của chính mình.');
  }

  const user = db.users.find((account) => account.id === userId);
  if (!user) {
    throw new ApiError(404, 'Không tìm thấy người dùng.');
  }

  user.isLocked = locked;
  addAudit(
    locked ? 'Khóa tài khoản' : 'Mở khóa tài khoản',
    'User',
    userId,
    `${locked ? 'Khóa' : 'Mở khóa'} tài khoản ${user.fullName}`,
  );
}

// Rules
export async function listRules(): Promise<ClassificationRule[]> {
  await delay();
  requireAdmin();
  return clone(db.rules);
}

export async function setRuleEnabled(
  ruleId: number,
  enabled: boolean,
): Promise<void> {
  await delay(200);
  requireAdmin();

  const rule = db.rules.find((item) => item.id === ruleId);
  if (!rule) {
    throw new ApiError(404, 'Không tìm thấy quy tắc.');
  }

  rule.enabled = enabled;
  addAudit(
    'Sửa quy tắc phân loại',
    'Rule',
    ruleId,
    `${enabled ? 'Bật' : 'Tắt'} quy tắc “${rule.pattern}” (${TYPE_LABEL[rule.documentType]})`,
  );
}

export async function getThresholds(): Promise<ConfidenceThresholds> {
  await delay(150);
  requireActor();
  return clone(db.settings);
}

export async function updateThresholds(
  thresholds: ConfidenceThresholds,
): Promise<ConfidenceThresholds> {
  await delay(200);
  requireAdmin();

  if (!isValidThresholds(thresholds)) {
    throw new ApiError(
      400,
      'Ngưỡng không hợp lệ: cần 0 < Trung bình < Cao ≤ 1.',
    );
  }

  const previous = clone(db.settings);
  db.settings = { ...thresholds };

  addAudit(
    'Sửa ngưỡng độ tin cậy',
    'SystemSetting',
    'classify',
    `Ngưỡng Trung bình ${formatPercent(previous.classifyMedium)} → ${formatPercent(thresholds.classifyMedium)}, Cao ${formatPercent(previous.classifyHigh)} → ${formatPercent(thresholds.classifyHigh)}`,
  );

  return clone(db.settings);
}

// Xem trước phân bố mức tin cậy theo ngưỡng nháp (không lưu DB, không ghi audit).
export async function previewConfidence(
  thresholds: ConfidenceThresholds,
): Promise<ConfidencePreview> {
  await delay(150);
  requireAdmin();

  if (!isValidThresholds(thresholds)) {
    throw new ApiError(
      400,
      'Ngưỡng không hợp lệ: cần 0 < Trung bình < Cao ≤ 1.',
    );
  }

  const confidences = db.documents
    .filter(
      (document) =>
        !document.isDeleted &&
        (document.status === 'Classified' || document.status === 'Confirmed'),
    )
    .map((document) => document.confidence);

  return countConfidenceLevels(confidences, thresholds);
}

// Dự phòng AI (Gemini): frontend chỉ đọc trạng thái/quota và bật/tắt.
export async function getLlmSettings(): Promise<LlmSettings> {
  await delay(150);
  requireAdmin();
  return clone(db.llmSettings);
}

export async function setLlmEnabled(enabled: boolean): Promise<void> {
  await delay(200);
  requireAdmin();

  if (enabled && db.llmSettings.status === 'key_missing') {
    throw new ApiError(400, 'Chưa cấu hình API key cho Gemini.');
  }

  db.llmSettings.enabled = enabled;
  addAudit(
    enabled ? 'Bật dự phòng AI' : 'Tắt dự phòng AI',
    'Setting',
    'llm',
    enabled ? 'Bật dự phòng AI (Gemini)' : 'Tắt dự phòng AI (Gemini)',
  );
}

// Audit logs
export async function listAuditLogs(
  query: AuditLogQuery = {},
): Promise<Paged<AuditLogEntry>> {
  await delay();
  requireAdmin();

  const {
    page = 1,
    pageSize = 20,
    action = 'all',
    fromDate = '',
    toDate = '',
    actorId = 'all',
  } = query;

  let rows =
    action === 'all'
      ? db.audit
      : db.audit.filter((entry) => entry.action === action);

  if (fromDate || toDate) {
    rows = rows.filter((entry) =>
      isWithinDateRange(entry.at, fromDate, toDate),
    );
  }

  if (actorId !== 'all') {
    rows = rows.filter((entry) => String(entry.actorId) === actorId);
  }

  const total = rows.length;
  const items = clone(rows).slice((page - 1) * pageSize, page * pageSize);
  return { items, total };
}

export async function listAuditActions(): Promise<string[]> {
  requireAdmin();
  return Array.from(new Set(db.audit.map((entry) => entry.action)));
}
