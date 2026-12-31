import type {
  HTMLAttributes,
  ReactNode,
  TdHTMLAttributes,
  ThHTMLAttributes,
} from 'react';

export interface TableColumn {
  width?: string;
  className?: string;
}

interface TableProps {
  columns: TableColumn[];
  head: ReactNode;
  children: ReactNode;
  tableClassName?: string;
  containerClassName?: string;
  headerClassName?: string;
}

const DEFAULT_HEADER_CLASS = 'border-b border-line bg-page/60';

export function Table({
  columns,
  head,
  children,
  tableClassName = '',
  containerClassName = '',
  headerClassName = DEFAULT_HEADER_CLASS,
}: TableProps) {
  const tableClasses = `w-full table-fixed border-collapse ${tableClassName}`;

  return (
    <div className={`overflow-x-auto ${containerClassName}`}>
      <table className={tableClasses}>
        <colgroup>
          {columns.map((column, index) => {
            const columnStyle = column.width
              ? { width: column.width }
              : undefined;

            return (
              <col
                key={index}
                style={columnStyle}
                className={column.className}
              />
            );
          })}
        </colgroup>
        <thead className={headerClassName}>
          <tr>{head}</tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

interface DataTableProps extends TableProps {
  className?: string;
}

export function DataTable({ className = '', ...tableProps }: DataTableProps) {
  const wrapperClasses = `rounded-ctl border-line bg-surface overflow-hidden border shadow-sm ${className}`;

  return (
    <div className={wrapperClasses}>
      <Table {...tableProps} />
    </div>
  );
}

export function Th({
  className = '',
  ...thProps
}: ThHTMLAttributes<HTMLTableCellElement>) {
  const thClasses = `py-2.5 text-left text-xs font-semibold tracking-wide uppercase ${className}`;

  return <th className={thClasses} {...thProps} />;
}

interface TdProps extends TdHTMLAttributes<HTMLTableCellElement> {
  truncate?: boolean;
}

export function Td({
  truncate = false,
  className = '',
  children,
  ...tdProps
}: TdProps) {
  const content = truncate ? (
    <div className="truncate">{children}</div>
  ) : (
    children
  );

  return (
    <td className={className} {...tdProps}>
      {content}
    </td>
  );
}

export function Tr({
  className = '',
  ...trProps
}: HTMLAttributes<HTMLTableRowElement>) {
  const trClasses = `h-row border-line border-b last:border-0 ${className}`;

  return <tr className={trClasses} {...trProps} />;
}
