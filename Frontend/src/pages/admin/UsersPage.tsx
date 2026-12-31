import { useMemo, useState, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import {
  CheckCircle2,
  KeyRound,
  Lock,
  LockOpen,
  Pencil,
  Plus,
  ShieldCheck,
  UserIcon,
} from 'lucide-react';
import { DataState } from '@/components/data/DataState';
import { Button, IconButton } from '@/components/ui/Button';
import {
  Card,
  PageHeader,
  StatisticsCard,
  TableHeader,
} from '@/components/ui/Card';
import { FormRow, Input, Select } from '@/components/ui/Field';
import { FilterBar } from '@/components/ui/FilterBar';
import { FilterSelect } from '@/components/ui/FilterSelect';
import { ConfirmDialog, Modal } from '@/components/ui/Modal';
import { SearchInput } from '@/components/ui/SearchInput';
import { Pagination } from '@/components/ui/Pagination';
import { Table, Td, Th, Tr } from '@/components/ui/Table';
import { ROLE_LABEL } from '@/constants/labels';
import { PAGE_SIZE } from '@/constants/pagination';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { useUserMutations, useUsers } from '@/hooks/useAdmin';
import { usePagination } from '@/hooks/usePagination';
import { useSearch } from '@/hooks/useSearch';
import type { NewUserInput } from '@/services/adminService';
import { errorMessage } from '@/services/errors';
import type { Role, User, UserQuery } from '@/types';

type StatusFilter = 'all' | 'active' | 'blocked';

const STATUS_OPTIONS = [
  { value: 'active', label: 'Đang hoạt động' },
  { value: 'blocked', label: 'Đã khóa' },
] as const;

const EMPTY_USER: NewUserInput = {
  username: '',
  email: '',
  fullName: '',
  role: 'VanThu',
  // unit: '',
  password: '',
};

const ROLE_OPTIONS = Object.keys(ROLE_LABEL) as Role[];

export function UsersPage() {
  const { user: me, refreshUser } = useAuth();
  const toast = useToast();
  const [page, setPage] = useState(1);
  const search = useSearch();
  const [role, setRole] = useState<Role | 'all'>('all');
  const [status, setStatus] = useState<StatusFilter>('all');

  const userQuery: UserQuery = {
    page,
    pageSize: PAGE_SIZE,
    search: search.debounced,
    role,
    status,
  };

  const users = useUsers(userQuery);
  const { setPage: setRemotePage } = usePagination({
    pageSize: PAGE_SIZE,
    resetOn: [search.debounced, role, status],
    onPageChange: setPage,
  });
  const { create, update, setLocked, resetPassword } = useUserMutations();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);
  const [resetTarget, setResetTarget] = useState<User | null>(null);
  const [lockTarget, setLockTarget] = useState<{
    id: number;
    username: string;
    locked: boolean;
  } | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<NewUserInput>({ defaultValues: EMPTY_USER });

  const stats = useMemo(() => {
    const userList = users.data?.items ?? [];

    return {
      total: users.data?.total ?? 0,
      active: userList.filter((account) => !account.isLocked).length,
      admins: userList.filter((account) => account.role === 'Admin').length,
    };
  }, [users.data]);

  const rows = users.data?.items ?? [];

  const hasFilter = search.hasText || role !== 'all' || status !== 'all';

  const clearFilters = () => {
    search.clear();
    setRole('all');
    setStatus('all');
  };

  const openCreate = () => {
    setEditing(null);
    reset(EMPTY_USER);
    setOpen(true);
  };

  const openEdit = (account: User) => {
    setEditing(account);
    reset({
      username: account.username,
      email: account.email,
      fullName: account.fullName,
      role: account.role,
      // unit: account.unit,
      password: '',
    });
    setOpen(true);
  };

  const closeModal = () => {
    setOpen(false);
    setEditing(null);
    reset(EMPTY_USER);
  };

  const onSubmit = async (values: NewUserInput) => {
    try {
      if (editing) {
        const isEditingSelf = editing.id === me?.id;

        await update.mutateAsync({
          id: editing.id,
          input: {
            username: values.username,
            email: values.email,
            fullName: values.fullName,
            role: isEditingSelf ? editing.role : values.role,
            // unit: values.unit,
          },
        });

        toast.success('Đã cập nhật người dùng.');
        closeModal();

        if (isEditingSelf) {
          await refreshUser();
        }
        return;
      }

      await create.mutateAsync(values);
      toast.success('Đã tạo tài khoản.');
      closeModal();
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const onConfirmToggleLock = async () => {
    if (!lockTarget) return;

    try {
      await setLocked.mutateAsync({
        id: lockTarget.id,
        locked: lockTarget.locked,
      });
      toast.success(
        lockTarget.locked ? 'Đã khóa tài khoản.' : 'Đã mở khóa tài khoản.',
      );
      setLockTarget(null);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const onResetPassword = async () => {
    if (!resetTarget) return;

    try {
      // BACKEND: chỉ gửi yêu cầu; admin không nhận/không đặt mật khẩu trực tiếp.
      await resetPassword.mutateAsync(resetTarget.id);
      toast.success(
        `Đã gửi yêu cầu đặt lại mật khẩu tới ${resetTarget.email}.`,
      );
      setResetTarget(null);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  let emptyTitle = 'Chưa có người dùng';
  let emptyHint = 'Thêm tài khoản đầu tiên để bắt đầu.';
  let emptyAction: ReactNode = (
    <Button icon={<Plus size={16} />} onClick={openCreate}>
      Thêm người dùng
    </Button>
  );

  if (hasFilter) {
    emptyTitle = 'Không tìm thấy người dùng';
    emptyHint = 'Thử từ khóa khác hoặc xóa bộ lọc.';
    emptyAction = (
      <Button variant="outline" onClick={clearFilters}>
        Xóa bộ lọc
      </Button>
    );
  }

  return (
    <>
      <PageHeader
        topTitle="Quản trị tài khoản"
        title="Quản lý Người dùng"
        subtitle="Quản lý tài khoản và quyền truy cập của các thành viên trong hệ thống."
        actions={
          <Button icon={<Plus size={16} />} onClick={openCreate}>
            Thêm người dùng
          </Button>
        }
      />
      <div className="mb-5 grid grid-cols-2 gap-3 sm:gap-3.5 lg:grid-cols-3">
        <StatisticsCard
          icon={UserIcon}
          tone="bg-blue-100 text-blue-600"
          accent="bg-blue-500"
          label="Tổng tài khoản"
          value={String(stats.total)}
          foot="Tất cả người dùng"
        />
        <StatisticsCard
          icon={CheckCircle2}
          tone="bg-green-100 text-green-600"
          accent="bg-green-500"
          label="Đang hoạt động"
          value={String(stats.active)}
          foot="Có thể truy cập hệ thống"
        />
        <StatisticsCard
          icon={ShieldCheck}
          tone="bg-yellow-100 text-yellow-600"
          accent="bg-yellow-500"
          label="Quản trị viên"
          value={String(stats.admins)}
          foot="Quyền quản trị hệ thống"
        />
      </div>

      <Card className="overflow-hidden py-3">
        <div className="px-4">
          <TableHeader
            title="Danh sách tài khoản"
            subtitle="Thông tin người dùng và phân quyền"
          />
        </div>
        <FilterBar
          className="px-4 pb-3"
          hasFilter={hasFilter}
          onClear={clearFilters}
        >
          <SearchInput
            ariaLabel="Tìm kiếm theo tên đăng nhập, họ tên hoặc email"
            placeholder="Tìm theo tên đăng nhập, họ tên hoặc email"
            className="w-full sm:w-auto sm:min-w-56 sm:flex-2"
            value={search.text}
            onChange={search.setText}
          />
          <FilterSelect<Role>
            ariaLabel="Lọc theo vai trò"
            className="w-full sm:w-auto sm:flex-1"
            value={role}
            onChange={setRole}
            allLabel="Tất cả vai trò"
            options={ROLE_OPTIONS.map((r) => ({
              value: r,
              label: ROLE_LABEL[r],
            }))}
          />
          <FilterSelect<'active' | 'blocked'>
            ariaLabel="Lọc theo trạng thái"
            className="w-full sm:w-auto sm:flex-1"
            value={status}
            onChange={setStatus}
            allLabel="Tất cả trạng thái"
            options={STATUS_OPTIONS}
          />
        </FilterBar>
        <DataState
          isLoading={users.isLoading}
          error={users.error}
          isEmpty={rows.length === 0}
          onRetry={() => users.refetch()}
          emptyTitle={emptyTitle}
          emptyHint={emptyHint}
          emptyAction={emptyAction}
        >
          <Table
            tableClassName="min-w-[760px]"
            containerClassName="border-line border-t"
            headerClassName="border-line bg-primary-soft border-b"
            columns={[
              { width: '20%' },
              { width: '22%' },
              { width: '14%' },
              { width: '16%' },
              { width: '18%' },
            ]}
            head={
              <>
                <Th className="text-primary px-4">Người Dùng</Th>
                <Th className="text-primary px-4">Họ tên</Th>
                <Th className="text-primary px-4">Vai trò</Th>
                <Th className="text-primary px-4.5">Trạng thái</Th>
                <Th className="text-primary px-4 text-right">Thao tác</Th>
              </>
            }
          >
            {rows.map((account) => {
              const isLocked = account.isLocked;
              const isCurrentUser = account.id === me?.id;
              const lockTitle = isCurrentUser
                ? 'Không thể khóa/mở khóa chính mình'
                : isLocked
                  ? 'Mở khóa'
                  : 'Khóa';

              return (
                <Tr key={account.id} className={isLocked ? 'opacity-60' : ''}>
                  <Td className="px-4">
                    <div className="min-w-0">
                      <b
                        title={account.username}
                        className="text-ink block truncate text-[13px] font-semibold"
                      >
                        {account.username}
                      </b>
                      <small
                        title={account.email}
                        className="text-ink-muted block truncate text-[11px]"
                      >
                        {account.email}
                      </small>
                    </div>
                  </Td>
                  <Td
                    truncate
                    title={account.fullName}
                    className="text-ink px-4 text-sm"
                  >
                    {account.fullName}
                  </Td>
                  <Td className="text-ink px-4 text-sm">
                    {ROLE_LABEL[account.role]}
                  </Td>
                  <Td className="px-4">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        isLocked
                          ? 'bg-st-failed-bg text-st-failed-fg'
                          : 'bg-st-confirmed-bg text-st-confirmed-fg'
                      }`}
                    >
                      {isLocked ? 'Đã khóa' : 'Hoạt động'}
                    </span>
                  </Td>
                  <Td className="px-4">
                    <div className="flex items-center justify-end gap-1">
                      <IconButton
                        label={`Sửa ${account.username}`}
                        title="Sửa"
                        icon={<Pencil size={14} />}
                        onClick={() => openEdit(account)}
                      />
                      <IconButton
                        label={`Đặt lại mật khẩu ${account.username}`}
                        title="Đặt lại mật khẩu"
                        variant="ghost"
                        icon={<KeyRound size={14} />}
                        onClick={() => setResetTarget(account)}
                      />
                      <IconButton
                        variant={isLocked ? 'outline' : 'outline-danger'}
                        label={
                          isLocked
                            ? `Mở khóa ${account.username}`
                            : `Khóa ${account.username}`
                        }
                        title={lockTitle}
                        icon={
                          isLocked ? <LockOpen size={14} /> : <Lock size={14} />
                        }
                        disabled={isCurrentUser}
                        onClick={() =>
                          setLockTarget({
                            id: account.id,
                            username: account.username,
                            locked: !isLocked,
                          })
                        }
                      />
                    </div>
                  </Td>
                </Tr>
              );
            })}
          </Table>
          <Pagination
            page={page}
            pageSize={PAGE_SIZE}
            total={users.data?.total ?? 0}
            onChange={setRemotePage}
          />
        </DataState>
      </Card>

      <Modal
        open={open}
        title={editing ? 'Chỉnh sửa người dùng' : 'Thêm người dùng'}
        onClose={closeModal}
        footer={
          <>
            <Button variant="outline" onClick={closeModal}>
              Hủy
            </Button>
            <Button
              loading={editing ? update.isPending : create.isPending}
              onClick={handleSubmit(onSubmit)}
            >
              {editing ? 'Lưu thay đổi' : 'Tạo tài khoản'}
            </Button>
          </>
        }
      >
        <form noValidate onSubmit={(e) => e.preventDefault()}>
          <FormRow
            label="Tên đăng nhập"
            htmlFor="nu-username"
            error={errors.username?.message}
          >
            <Input
              id="nu-username"
              invalid={!!errors.username}
              {...register('username', { required: 'Nhập tên đăng nhập.' })}
            />
          </FormRow>
          <FormRow
            label="Email"
            htmlFor="nu-email"
            error={errors.email?.message}
          >
            <Input
              id="nu-email"
              type="email"
              invalid={!!errors.email}
              {...register('email', {
                required: 'Nhập email.',
                pattern: {
                  value: /^\S+@\S+\.\S+$/,
                  message: 'Email không hợp lệ.',
                },
              })}
            />
          </FormRow>
          <FormRow
            label="Họ tên"
            htmlFor="nu-fullname"
            error={errors.fullName?.message}
          >
            <Input
              id="nu-fullname"
              invalid={!!errors.fullName}
              {...register('fullName', { required: 'Nhập họ tên.' })}
            />
          </FormRow>
          <FormRow
            label="Vai trò"
            htmlFor="nu-role"
            hint={
              editing?.id === me?.id
                ? 'Không thể tự đổi vai trò của chính mình.'
                : undefined
            }
          >
            <Select
              id="nu-role"
              disabled={editing?.id === me?.id}
              {...register('role')}
            >
              <option value="VanThu">{ROLE_LABEL.VanThu}</option>
              <option value="Admin">{ROLE_LABEL.Admin}</option>
            </Select>
          </FormRow>
          {/* <FormRow label="Đơn vị" htmlFor="nu-unit">
            <Input id="nu-unit" {...register('unit')} />
          </FormRow> */}
          {!editing && (
            <FormRow
              label="Mật khẩu"
              htmlFor="nu-password"
              error={errors.password?.message}
              hint="Tối thiểu 6 ký tự."
            >
              <Input
                id="nu-password"
                type="password"
                invalid={!!errors.password}
                {...register('password', {
                  required: 'Nhập mật khẩu.',
                  minLength: { value: 6, message: 'Tối thiểu 6 ký tự.' },
                })}
              />
            </FormRow>
          )}
          {/* {editing && (
            <p className="text-ink-muted m-0 mt-1 text-xs">
              Mật khẩu không được đặt trực tiếp tại đây. Dùng nút “Đặt lại mật
              khẩu” trong danh sách để gửi yêu cầu cho người dùng.
            </p>
          )} */}
        </form>
      </Modal>

      <ConfirmDialog
        open={!!resetTarget}
        title="Đặt lại mật khẩu"
        message={
          <>
            Hệ thống sẽ gửi email đặt lại mật khẩu tới{' '}
            <strong>{resetTarget?.email}</strong>. Quản trị viên không đặt mật
            khẩu trực tiếp.
          </>
        }
        confirmLabel="Gửi yêu cầu"
        loading={resetPassword.isPending}
        onConfirm={onResetPassword}
        onClose={() => setResetTarget(null)}
      />

      <ConfirmDialog
        open={!!lockTarget}
        danger={lockTarget?.locked}
        title={lockTarget?.locked ? 'Khóa tài khoản?' : 'Mở khóa tài khoản?'}
        confirmLabel={lockTarget?.locked ? 'Khóa' : 'Mở khóa'}
        loading={setLocked.isPending}
        onConfirm={onConfirmToggleLock}
        onClose={() => {
          if (!setLocked.isPending) setLockTarget(null);
        }}
        message={
          lockTarget?.locked ? (
            <>
              Tài khoản <strong>{lockTarget.username}</strong> sẽ không thể đăng
              nhập cho đến khi được mở khóa.
            </>
          ) : (
            <>
              Tài khoản <strong>{lockTarget?.username}</strong> sẽ có thể đăng
              nhập lại.
            </>
          )
        }
      />
    </>
  );
}
