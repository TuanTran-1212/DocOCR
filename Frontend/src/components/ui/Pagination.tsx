import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationProps {
  page: number;
  pageSize: number;
  total: number;
  onChange: (page: number) => void;
}

function getPageWindow(page: number, pageCount: number): Array<number | '…'> {
  const pageNumbers = new Set<number>([1, pageCount, page - 1, page, page + 1]);
  const sortedPages = [...pageNumbers]
    .filter((pageNumber) => pageNumber >= 1 && pageNumber <= pageCount)
    .sort((left, right) => left - right);
  const pageWindow: Array<number | '…'> = [];

  sortedPages.forEach((pageNumber, index) => {
    const previousPage = sortedPages[index - 1];

    if (index > 0 && pageNumber - previousPage > 1) {
      pageWindow.push('…');
    }

    pageWindow.push(pageNumber);
  });

  return pageWindow;
}

export function Pagination({
  page,
  pageSize,
  total,
  onChange,
}: PaginationProps) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const firstItem = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const lastItem = Math.min(total, page * pageSize);
  const buttonClass =
    'inline-flex size-8 items-center justify-center rounded-ctl border text-[13px]';

  return (
    <div className="text-ink-muted flex flex-wrap items-center justify-between gap-2 px-4 pt-2.5 text-[13px]">
      <span className="w-full text-center sm:w-auto sm:text-left">
        {total === 0
          ? 'Không có văn bản'
          : `Hiển thị ${firstItem}–${lastItem} / ${total} văn bản`}
      </span>
      <nav
        aria-label="Phân trang"
        className="flex w-full flex-wrap items-center justify-center gap-1 sm:w-auto sm:justify-end"
      >
        <button
          type="button"
          aria-label="Trang trước"
          disabled={page <= 1}
          onClick={() => onChange(page - 1)}
          className={`${buttonClass} border-line bg-surface disabled:opacity-40`}
        >
          <ChevronLeft size={16} />
        </button>

        {getPageWindow(page, pageCount).map((pageNumber, index) => {
          if (pageNumber === '…') {
            return (
              <span key={`gap${index}`} className="px-1">
                …
              </span>
            );
          }

          const isCurrentPage = pageNumber === page;

          return (
            <button
              key={pageNumber}
              type="button"
              aria-current={isCurrentPage ? 'page' : undefined}
              onClick={() => onChange(pageNumber)}
              className={`${buttonClass} ${
                isCurrentPage
                  ? 'border-primary bg-primary text-white'
                  : 'border-line bg-surface text-ink hover:bg-line/50'
              }`}
            >
              {pageNumber}
            </button>
          );
        })}

        <button
          type="button"
          aria-label="Trang sau"
          disabled={page >= pageCount}
          onClick={() => onChange(page + 1)}
          className={`${buttonClass} border-line bg-surface disabled:opacity-40`}
        >
          <ChevronRight size={16} />
        </button>
      </nav>
    </div>
  );
}
