import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDownToLine,
  CheckCircle2,
  Clock,
  FileText,
  RotateCcw,
  Trash2,
  UploadCloud,
  XCircle,
} from 'lucide-react';
import { DataState } from '@/components/data/DataState';
import { DocumentTable } from '@/components/domain/DocumentTable';
import { Button } from '@/components/ui/Button';
import { PageHeader, StatisticsCard, TableHeader } from '@/components/ui/Card';
import { FilterBar } from '@/components/ui/FilterBar';
import { FilterDate } from '@/components/ui/FilterDate';
import { FilterSelect } from '@/components/ui/FilterSelect';
import { ConfirmDialog } from '@/components/ui/Modal';
import { Pagination } from '@/components/ui/Pagination';
import { SearchInput } from '@/components/ui/SearchInput';
import {
  CONFIDENCE_LABEL,
  CONFIDENCE_ORDER,
  STATUS_LABEL,
  STATUS_ORDER,
  TYPE_LABEL,
  TYPE_ORDER,
} from '@/constants/labels';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import {
  useDocumentList,
  useDocumentMutations,
  useDocumentSummary,
  useUserOptions,
} from '@/hooks/useDocuments';
import { useSearch } from '@/hooks/useSearch';
import { PAGE_SIZE } from '@/constants/pagination';
import { errorMessage } from '@/services/errors';
import type {
  ConfidenceLevel,
  DocumentQuery,
  DocumentStatus,
  DocumentType,
} from '@/types';
import { canModifyDocument } from '@/utils/permissions';
import { formatDateTime } from '@/utils/text';

function getTabClass(isActive: boolean): string {
  const base = '-mb-px border-b-2 px-4 py-2 text-sm font-medium';

  if (isActive) {
    return `${base} border-primary text-primary`;
  }

  return `${base} border-transparent text-ink-muted hover:text-ink`;
}

// Kho văn bản có tab Đang lưu trữ / Đã xóa, lọc, tìm kiếm, chọn nhiều, xóa mềm và khôi phục.
export function DocumentsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [tab, setTab] = useState<DocumentQuery['tab']>('active');
  const search = useSearch();
  const [type, setType] = useState<DocumentQuery['type']>('all');
  const [status, setStatus] = useState<DocumentQuery['status']>('all');
  const [uploaderId, setUploaderId] = useState<string>('all');
  const [confidence, setConfidence] =
    useState<DocumentQuery['confidence']>('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [confirm, setConfirm] = useState<'delete' | 'restore' | null>(null);

  const query: DocumentQuery = {
    tab,
    search: search.debounced,
    type,
    status,
    uploaderId,
    confidence,
    fromDate,
    toDate,
    page,
    pageSize: PAGE_SIZE,
  };

  const list = useDocumentList(query);
  const summary = useDocumentSummary();
  const users = useUserOptions();
  const { remove, restore } = useDocumentMutations();

  // Đổi bộ lọc hoặc tab thì về trang 1 và bỏ chọn
  useEffect(() => {
    setPage(1);
    setSelected(new Set());
  }, [
    tab,
    search.debounced,
    type,
    status,
    uploaderId,
    confidence,
    fromDate,
    toDate,
  ]);

  const rows = list.data?.items ?? [];
  const total = list.data?.total ?? 0;
  const isDeletedTab = tab === 'deleted';
  const hasFilter =
    !!search.debounced ||
    type !== 'all' ||
    status !== 'all' ||
    uploaderId !== 'all' ||
    confidence !== 'all' ||
    !!fromDate ||
    !!toDate;

  const selectedDocuments = rows.filter((document) =>
    selected.has(document.id),
  );
  const confirmedCount = selectedDocuments.filter(
    (document) => document.status === 'Confirmed',
  ).length;

  if (!user) return null;

  const toggle = (id: number) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const toggleAll = (checked: boolean) => {
    if (!checked) {
      setSelected(new Set());
      return;
    }

    const selectableRows = rows.filter((document) =>
      canModifyDocument(user, document),
    );
    setSelected(new Set(selectableRows.map((document) => document.id)));
  };

  const clearFilters = () => {
    search.clear();
    setType('all');
    setStatus('all');
    setUploaderId('all');
    setConfidence('all');
    setFromDate('');
    setToDate('');
  };

  const runBulk = async (kind: 'delete' | 'restore') => {
    const ids = [...selected];
    const mutation = kind === 'delete' ? remove : restore;
    const actionLabel = kind === 'delete' ? 'Đã xóa' : 'Đã khôi phục';

    try {
      const result = await mutation.mutateAsync(ids);

      if (result.done.length) {
        toast.success(`${actionLabel} ${result.done.length} văn bản.`);
      }
      if (result.denied.length) {
        toast.error(
          `Không có quyền với ${result.denied.length} văn bản (không phải của bạn).`,
        );
      }
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setSelected(new Set());
      setConfirm(null);
    }
  };

  const exportCsv = () => {
    const escape = (value: string) => `"${value.replace(/"/g, '""')}"`;
    const header = [
      'Tên tệp',
      'Loại',
      'Trạng thái',
      'Người tải lên',
      'Ngày tải lên',
      'Lưu trữ',
    ];
    const lines = rows.map((row) => [
      row.fileName,
      TYPE_LABEL[row.documentType],
      STATUS_LABEL[row.status],
      row.uploadedByName,
      formatDateTime(row.uploadedAt),
      row.isDeleted ? 'Đã xóa' : 'Đang lưu trữ',
    ]);
    const csv = [header, ...lines]
      .map((line) => line.map(escape).join(','))
      .join('\r\n');
    const blob = new Blob([`\uFEFF${csv}`], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `van-ban-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    toast.info(`Đã xuất ${rows.length} văn bản đang hiển thị.`);
  };

  let emptyTitle = 'Kho văn bản đang trống';
  let emptyHint: string | undefined = 'Tải lên văn bản đầu tiên để bắt đầu.';
  let emptyAction: ReactNode = (
    <Link to="/upload">
      <Button>Tải lên văn bản</Button>
    </Link>
  );

  if (hasFilter) {
    emptyTitle = 'Không có văn bản khớp bộ lọc';
    emptyHint = 'Thử đổi từ khóa hoặc xóa bộ lọc.';
    emptyAction = (
      <Button variant="outline" onClick={clearFilters}>
        Xóa bộ lọc
      </Button>
    );
  } else if (isDeletedTab) {
    emptyTitle = 'Không có văn bản đã xóa';
    emptyHint = undefined;
    emptyAction = undefined;
  }

  return (
    <>
      <PageHeader
        topTitle="Quản lý tài liệu"
        title="Kho văn bản"
        subtitle="Quản lý, tra cứu và theo dõi trạng thái xử lí của đơn vị."
        actions={
          <Link to="/upload">
            <Button icon={<UploadCloud size={16} />}>Tải văn bản lên</Button>
          </Link>
        }
      />
      <div className="mb-5 grid grid-cols-2 gap-3 sm:gap-3.5 lg:grid-cols-4">
        <StatisticsCard
          icon={FileText}
          tone="bg-blue-100 text-blue-600"
          accent="bg-blue-500"
          label="Tổng số văn bản"
          value={String(summary.data?.total ?? 0)}
          foot="Trong kho dữ liệu"
        />
        <StatisticsCard
          icon={CheckCircle2}
          tone="bg-green-100 text-green-600"
          accent="bg-green-500"
          label="Đã xác nhận"
          value={String(summary.data?.confirmed ?? 0)}
          foot="Được hệ thống xác nhận"
        />
        <StatisticsCard
          icon={Clock}
          tone="bg-yellow-100 text-yellow-600"
          accent="bg-yellow-500"
          label="Đang chờ xử lý"
          value={String(summary.data?.awaitingReview ?? 0)}
          foot="Cần kiểm tra trên hệ thống"
        />
        <StatisticsCard
          icon={XCircle}
          tone="bg-red-100 text-red-600"
          accent="bg-red-500"
          label="Lỗi xử lý"
          value={String(summary.data?.failed ?? 0)}
          foot="Cần xử lý lại"
        />
      </div>
      <div className="border-line flex border-b" role="tablist">
        <button
          role="tab"
          aria-selected={tab === 'active'}
          className={getTabClass(tab === 'active')}
          onClick={() => setTab('active')}
        >
          Đang lưu trữ
        </button>
        <button
          role="tab"
          aria-selected={tab === 'deleted'}
          className={getTabClass(tab === 'deleted')}
          onClick={() => setTab('deleted')}
        >
          Đã xóa
        </button>
      </div>
      <div className="gap-2 bg-white p-4">
        <TableHeader
          title="Danh sách văn bản"
          subtitle="Danh sách tất cả tài liệu đã tải lên hệ thống"
          actions={
            <Button
              variant="outline"
              icon={<ArrowDownToLine size={16} />}
              disabled={rows.length === 0}
              onClick={exportCsv}
            >
              Xuất danh sách
            </Button>
          }
        />
        <FilterBar
          hasFilter={hasFilter}
          onClear={clearFilters}
          actions={
            <>
              {selected.size > 0 && (
                <span className="rounded-ctl border p-2 font-medium">
                  Đã chọn {selected.size}
                </span>
              )}
              {tab === 'active' ? (
                <Button
                  variant="outline-danger"
                  icon={<Trash2 size={16} />}
                  disabled={selected.size === 0}
                  onClick={() => setConfirm('delete')}
                >
                  Xóa
                </Button>
              ) : (
                <Button
                  variant="outline"
                  icon={<RotateCcw size={16} />}
                  disabled={selected.size === 0}
                  onClick={() => setConfirm('restore')}
                >
                  Khôi phục
                </Button>
              )}
            </>
          }
        >
          <SearchInput
            ariaLabel="Tìm kiếm văn bản"
            placeholder="Tìm theo tên tệp hoặc nội dung"
            className="w-full sm:w-auto sm:min-w-72 sm:flex-2"
            value={search.text}
            onChange={search.setText}
          />

          <FilterSelect<DocumentType>
            ariaLabel="Lọc theo loại"
            className="w-full sm:w-auto sm:min-w-72 sm:flex-1"
            value={type}
            onChange={setType}
            allLabel="Tất cả loại"
            options={TYPE_ORDER.map((t) => ({
              value: t,
              label: TYPE_LABEL[t],
            }))}
          />
          <FilterSelect<DocumentStatus>
            ariaLabel="Lọc theo trạng thái"
            className="w-full sm:w-auto sm:min-w-72 sm:flex-1"
            value={status}
            onChange={setStatus}
            allLabel="Mọi trạng thái"
            options={STATUS_ORDER.map((s) => ({
              value: s,
              label: STATUS_LABEL[s],
            }))}
          />
          <FilterSelect<string>
            ariaLabel="Lọc theo người tải lên"
            className="w-full sm:w-auto sm:min-w-72 sm:flex-1"
            value={uploaderId}
            onChange={setUploaderId}
            allLabel="Mọi người tải lên"
            options={(users.data ?? []).map((u) => ({
              value: String(u.id),
              label: u.fullName,
            }))}
          />
          <FilterSelect<ConfidenceLevel>
            ariaLabel="Lọc theo độ tin cậy"
            className="w-full sm:w-auto sm:min-w-44 sm:flex-none"
            value={confidence}
            onChange={setConfidence}
            allLabel="Mọi độ tin cậy"
            options={CONFIDENCE_ORDER.map((level) => ({
              value: level,
              label: CONFIDENCE_LABEL[level],
            }))}
          />
          <FilterDate
            from={fromDate}
            to={toDate}
            onFromChange={setFromDate}
            onToChange={setToDate}
            className="w-full sm:w-auto sm:min-w-72 sm:flex-1/3"
          />
        </FilterBar>
      </div>

      <DataState
        isLoading={list.isLoading}
        error={list.error}
        isEmpty={rows.length === 0}
        onRetry={() => list.refetch()}
        emptyTitle={emptyTitle}
        emptyHint={emptyHint}
        emptyAction={emptyAction}
      >
        <DocumentTable
          rows={rows}
          user={user}
          selected={selected}
          onToggle={toggle}
          onToggleAll={toggleAll}
          deletedTab={isDeletedTab}
        />
        <Pagination
          page={page}
          pageSize={PAGE_SIZE}
          total={total}
          onChange={setPage}
        />
      </DataState>

      <ConfirmDialog
        open={confirm === 'delete'}
        danger
        title={`Xóa ${selected.size} văn bản?`}
        confirmLabel="Xóa"
        loading={remove.isPending}
        onClose={() => setConfirm(null)}
        onConfirm={() => runBulk('delete')}
        message={
          <>
            <p className="m-0">
              Văn bản sẽ chuyển sang tab “Đã xóa” và có thể khôi phục. Trạng
              thái xử lý được giữ nguyên.
            </p>
            {confirmedCount > 0 && (
              <p className="rounded-ctl border-st-pending-fg/30 bg-st-pending-bg text-st-pending-fg m-0 mt-3 border px-3 py-2">
                Cảnh báo: có {confirmedCount} văn bản{' '}
                <strong>đã xác nhận</strong> (dữ liệu chính thức) trong số được
                chọn.
              </p>
            )}
          </>
        }
      />
      <ConfirmDialog
        open={confirm === 'restore'}
        title={`Khôi phục ${selected.size} văn bản?`}
        confirmLabel="Khôi phục"
        loading={restore.isPending}
        onClose={() => setConfirm(null)}
        onConfirm={() => runBulk('restore')}
        message="Văn bản sẽ quay lại tab “Đang lưu trữ” với trạng thái trước khi xóa."
      />
    </>
  );
}
