import { useState } from 'react';
import { Download, FileText, ZoomIn, ZoomOut } from 'lucide-react';
import type { DocumentItem } from '@/types';
import { Button } from '@/components/ui/Button';
//xem trước bản gốc. Ở bản mock chỉ ảnh vừa tải lên mới có đường dẫn xem trước;
//khi có backend, thay bằng URL của GET /documents/{id}/file (img cho ảnh, iframe cho PDF).
export function PreviewPane({ doc }: { doc: DocumentItem }) {
  const [zoom, setZoom] = useState(100);
  const canZoom = !!doc.previewUrl;

  const handleDownload = () => {
    if (!doc.previewUrl) return;

    const anchor = document.createElement('a');
    anchor.href = doc.previewUrl;
    anchor.download = doc.fileName;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  };

  return (
    <div className="rounded-ctl border-line bg-surface flex h-105 flex-col overflow-hidden border shadow-sm sm:h-130 lg:sticky lg:top-18 lg:h-[calc(100vh-100px)]">
      <div className="border-line flex flex-wrap items-center justify-between gap-2 border-b px-4 pt-4 pb-3 sm:px-5 sm:pt-4.5">
        <div className="min-w-0">
          <h2 className="text-base font-semibold">Bản xem trước</h2>
          <span className="block truncate text-[10px] text-ink-muted">
            {doc.fileName}
          </span>
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            aria-label="Tải bản gốc"
            icon={<Download size={14} />}
            disabled={!doc.previewUrl}
            onClick={handleDownload}
          >
            <span className="hidden sm:inline">Tải bản gốc</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            aria-label="Thu nhỏ"
            disabled={!canZoom || zoom <= 50}
            onClick={() => setZoom((currentZoom) => currentZoom - 25)}
            icon={<ZoomOut size={14} />}
          />
          <span className="w-12 text-center text-[13px] tabular-nums">
            {zoom}%
          </span>
          <Button
            variant="outline"
            size="sm"
            aria-label="Phóng to"
            disabled={!canZoom || zoom >= 300}
            onClick={() => setZoom((currentZoom) => currentZoom + 25)}
            icon={<ZoomIn size={14} />}
          />
        </div>
      </div>
      <div className="bg-page flex-1 overflow-auto p-4">
        {doc.previewUrl ? (
          // Nội dung ảnh do người dùng tải lên
          // Sửa sau khi có backend: PDF thì dùng iframe, ảnh thì img, zoom bằng CSS transform scale
          <img
            src={doc.previewUrl}
            alt={`Bản gốc ${doc.fileName}`}
            style={{ width: `${zoom}%` }}
            className="mx-auto block max-w-none shadow"
          />
        ) : (
          <div className="text-ink-muted mx-auto flex aspect-[1/1.414] w-full max-w-130 flex-col items-center justify-center gap-2 rounded bg-white shadow">
            <FileText size={40} />
            <p className="m-0 text-center text-[13px]">
              Bản xem trước ({doc.fileType})
              <br />
              chưa có ở chế độ dữ liệu giả
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
