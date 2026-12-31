import { useRef, useState, type DragEvent } from 'react';
import { UploadCloud } from 'lucide-react';
import { MAX_UPLOAD_BYTES } from '@/constants/labels';

interface FileDropzoneProps {
  onFiles: (files: File[]) => void;
  disabled?: boolean;
}

// định dạng/dung lượng nằm ở service (backend check).
export function FileDropzone({ onFiles, disabled }: FileDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleDrop = (event: DragEvent) => {
    event.preventDefault();
    setIsDragging(false);

    if (disabled) return;

    const files = Array.from(event.dataTransfer.files);

    if (files.length) {
      onFiles(files);
    }
  };

  const handleDragOver = (event: DragEvent) => {
    event.preventDefault();
    setIsDragging(true);
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
      className={`flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed px-4 py-8 text-center transition-colors sm:px-6 sm:py-12 ${
        isDragging
          ? 'border-primary bg-primary-soft'
          : 'border-line-strong bg-surface'
      }`}
    >
      <UploadCloud size={36} className="text-primary" />
      <p className="m-0 text-base font-medium">Kéo thả tệp vào đây</p>
      <p className="text-ink-muted m-0">hoặc</p>
      <button
        type="button"
        disabled={disabled}
        onClick={() => inputRef.current?.click()}
        className="rounded-ctl border-primary bg-surface text-primary hover:bg-primary border px-4 py-2 font-medium hover:text-white disabled:opacity-50"
      >
        Chọn tệp từ máy
      </button>
      <p className="text-ink-muted m-0 mt-1 text-xs">
        JPG, PNG hoặc PDF · tối đa {MAX_UPLOAD_BYTES / (1024 * 1024)} MB mỗi
        tệp · một tệp là một văn bản
      </p>
      <input
        ref={inputRef}
        type="file"
        multiple
        accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
        className="sr-only"
        aria-label="Chọn tệp để tải lên"
        onChange={(event) => {
          const files = Array.from(event.target.files ?? []);

          if (files.length) {
            onFiles(files);
          }

          event.target.value = ''; // cho phép chọn lại cùng một tệp
        }}
      />
    </div>
  );
}
