import { useState } from 'react';
import { RotateCw } from 'lucide-react';
import { DataState } from '@/components/data/DataState';
import { Button } from '@/components/ui/Button';
import { Card, PageHeader, TableHeader } from '@/components/ui/Card';
import { FilterBar } from '@/components/ui/FilterBar';
import { FilterDate } from '@/components/ui/FilterDate';
import { FilterSelect } from '@/components/ui/FilterSelect';
import { Pagination } from '@/components/ui/Pagination';
import { Table, Td, Th, Tr } from '@/components/ui/Table';
import { useAuditActions, useAuditLogs } from '@/hooks/useAdmin';
import { useUserOptions } from '@/hooks/useDocuments';
import { usePagination } from '@/hooks/usePagination';
import { PAGE_SIZE } from '@/constants/pagination';
import { formatDateTime } from '@/utils/text';
import type { AuditLogQuery } from '@/types';

export function AuditLogsPage() {
  const [page, setPage] = useState(1);
  const [action, setAction] = useState<string>('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [actorId, setActorId] = useState<string>('all');
  const query: AuditLogQuery = {
    page,
    pageSize: PAGE_SIZE,
    action,
    fromDate,
    toDate,
    actorId,
  };

  const logs = useAuditLogs(query);
  const users = useUserOptions();
  const actions = useAuditActions();
  const { setPage: setRemotePage } = usePagination({
    pageSize: PAGE_SIZE,
    resetOn: [action, fromDate, toDate, actorId],
    onPageChange: setPage,
  });

  const hasFilter =
    action !== 'all' || !!fromDate || !!toDate || actorId !== 'all';

  const clearFilters = () => {
    setAction('all');
    setFromDate('');
    setToDate('');
    setActorId('all');
  };

  return (
    <>
      <PageHeader
        topTitle="Kiểm soát hoạt động"
        title="Nhật ký thao tác"
        subtitle="Kiểm tra, theo dõi hoạt động của hệ thống."
        actions={
          <Button
            variant="outline"
            size="sm"
            icon={<RotateCw size={14} />}
            loading={logs.isFetching}
            onClick={() => logs.refetch()}
          >
            Làm mới
          </Button>
        }
      />
      <Card className="overflow-hidden py-3">
        <div className="px-4">
          <TableHeader
            title="Danh sách nhật ký"
            subtitle="Thao tác của người dùng trên hệ thống"
          />
        </div>
        <FilterBar
          className="px-4 pb-3"
          hasFilter={hasFilter}
          onClear={clearFilters}
        >
          <FilterDate
            from={fromDate}
            to={toDate}
            onFromChange={setFromDate}
            onToChange={setToDate}
            className="w-full sm:w-auto sm:min-w-72 sm:flex-2"
          />
          <FilterSelect<string>
            ariaLabel="Lọc theo thao tác"
            className="w-full sm:w-auto sm:min-w-56 sm:flex-1"
            value={action}
            onChange={setAction}
            allLabel="Mọi thao tác"
            options={(actions.data ?? []).map((item) => ({
              value: item,
              label: item,
            }))}
          />
          <FilterSelect<string>
            ariaLabel="Lọc theo người thực hiện"
            className="w-full sm:w-auto sm:min-w-72 sm:flex-2"
            value={actorId}
            onChange={setActorId}
            allLabel="Mọi người thực hiện"
            options={(users.data ?? []).map((u) => ({
              value: String(u.id),
              label: u.fullName,
            }))}
          />
        </FilterBar>

        <DataState
          isLoading={logs.isLoading}
          error={logs.error}
          isEmpty={(logs.data?.items?.length ?? 0) === 0}
          onRetry={() => logs.refetch()}
          emptyTitle="Không có bản ghi nào"
          emptyHint={
            hasFilter
              ? 'Thử chọn người thực hiện hoặc khoảng ngày khác.'
              : undefined
          }
        >
          <Table
            tableClassName="min-w-[720px]"
            containerClassName="border-line border-t"
            headerClassName="border-line bg-primary-soft border-b"
            columns={[{ width: '25%' }, { width: '25%' }, { width: '50%' }]}
            head={
              <>
                <Th className="text-primary px-4">Thời điểm</Th>
                <Th className="text-primary px-4">Người thực hiện</Th>
                <Th className="text-primary px-4">Chi tiết</Th>
              </>
            }
          >
            {logs.data?.items?.map((log) => {
              // const entityLabel = `${log.entityType} · ${log.entityId}`;
              const detailText = log.details;
              // ?? `${log.action} · ${entityLabel}`;

              return (
                <Tr key={log.id}>
                  <Td className="text-ink-muted px-4 whitespace-nowrap tabular-nums">
                    {formatDateTime(log.at)}
                  </Td>
                  <Td truncate title={log.actor} className="px-4 font-medium">
                    {log.actor}
                  </Td>
                  <Td className="px-4">
                    <div className="text-ink truncate" title={detailText}>
                      {detailText}
                    </div>
                    {/* <div
                      className="text-ink-muted truncate font-mono text-[11px]"
                      title={entityLabel}
                    >
                      {entityLabel}
                    </div> */}
                  </Td>
                </Tr>
              );
            })}
          </Table>
          <Pagination
            page={page}
            pageSize={PAGE_SIZE}
            total={logs.data?.total ?? 0}
            onChange={setRemotePage}
          />
        </DataState>
      </Card>
    </>
  );
}
