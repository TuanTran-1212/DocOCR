import { Link } from 'react-router-dom';
import { Checkbox } from '@/components/ui/Field';
import {
  ConfidenceBadge,
  StatusBadge,
  TypeBadge,
} from '@/components/domain/Badges';
import { DataTable, Td, Th, Tr } from '@/components/ui/Table';
import { useConfidenceThresholds } from '@/hooks/useConfidenceThresholds';
import type { DocumentItem, User } from '@/types';
import { getConfidenceLevel } from '@/utils/confidence';
import { canModifyDocument } from '@/utils/permissions';
import { formatDateTime } from '@/utils/text';

interface DocumentTableProps {
  rows: DocumentItem[];
  user: User;
  selected: Set<number>;
  onToggle: (id: number) => void;
  onToggleAll: (checked: boolean) => void;
  deletedTab: boolean;
}

export function DocumentTable({
  rows,
  user,
  selected,
  onToggle,
  onToggleAll,
  deletedTab,
}: DocumentTableProps) {
  const thresholds = useConfidenceThresholds();
  // Chỉ chọn được những văn bản mà người dùng có quyền thao tác.
  const selectableDocuments = rows.filter((document) =>
    canModifyDocument(user, document),
  );
  const allChecked =
    selectableDocuments.length > 0 &&
    selectableDocuments.every((document) => selected.has(document.id));
  const someChecked = selectableDocuments.some((document) =>
    selected.has(document.id),
  );

  return (
    <DataTable
      tableClassName="min-w-[760px]"
      headerClassName="border-line bg-primary-soft border-b"
      columns={[
        { width: '4%' },
        { width: '25%' },
        { width: '14%' },
        { width: '16%' },
        { width: '18%' },
        { width: '18%' },
        { width: '22%' },
      ]}
      head={
        <>
          <Th className="px-3 text-primary">
            <Checkbox
              label="Chọn tất cả trên trang"
              checked={allChecked}
              indeterminate={someChecked}
              disabled={selectableDocuments.length === 0}
              onChange={onToggleAll}
            />
          </Th>
          <Th className="px-3 text-primary">Tên tệp</Th>
          <Th className="px-4 text-primary">Loại</Th>
          <Th className="px-4 text-primary">Trạng thái</Th>
          <Th className="px-4 text-primary">Độ tin cậy</Th>
          <Th className="px-3 text-primary">Người tải lên</Th>
          <Th className="px-3 text-primary">
            {deletedTab ? 'Ngày xóa' : 'Ngày tải lên'}
          </Th>
        </>
      }
    >
      {rows.map((document) => {
        const canModify = canModifyDocument(user, document);
        const isSelected = selected.has(document.id);
        const isClassified =
          document.status === 'Classified' ||
          document.status === 'Confirmed';
        const displayDate = deletedTab
          ? (document.deletedAt ?? document.uploadedAt)
          : document.uploadedAt;

        return (
          <Tr
            key={document.id}
            className={
              isSelected ? 'bg-primary-soft' : 'hover:bg-page/70'
            }
          >
            <Td className="px-3">
              <Checkbox
                label={`Chọn ${document.fileName}`}
                checked={isSelected}
                disabled={!canModify}
                onChange={() => onToggle(document.id)}
              />
            </Td>
            <Td className="px-3">
              <Link
                to={`/review/${document.id}`}
                title={document.fileName}
                className="text-primary block truncate font-medium no-underline hover:underline"
              >
                {document.fileName}
              </Link>
              {document.status === 'Failed' && document.errorMessage && (
                <div
                  title={document.errorMessage}
                  className="text-st-failed-fg truncate text-xs"
                >
                  {document.errorMessage}
                </div>
              )}
            </Td>
            <Td className="px-3">
              {isClassified ? (
                <TypeBadge type={document.documentType} />
              ) : (
                <span className="text-ink-muted">—</span>
              )}
            </Td>
            <Td className="px-3">
              <StatusBadge status={document.status} />
            </Td>
            <Td className="px-3">
              {isClassified ? (
                <ConfidenceBadge
                  level={getConfidenceLevel(document.confidence, thresholds)}
                  value={document.confidence}
                />
              ) : (
                <span className="text-ink-muted">—</span>
              )}
            </Td>
            <Td
              truncate
              title={document.uploadedByName}
              className="text-ink-muted px-3"
            >
              {document.uploadedByName}
            </Td>
            <Td className="text-ink-muted px-3 whitespace-nowrap tabular-nums">
              {formatDateTime(displayDate)}
            </Td>
          </Tr>
        );
      })}
    </DataTable>
  );
}
