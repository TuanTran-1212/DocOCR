import { useEffect, useRef, useState } from 'react';
import { Camera, FileText, Images, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { FormRow, Input } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Modal';
import { MAX_UPLOAD_BYTES } from '@/constants/labels';
import { useToast } from '@/contexts/ToastContext';
import { defaultPdfFileName } from '@/utils/fileName';
import { imagesToPdf } from '@/utils/imageToPdf';

interface PhotoItem {
  id: string;
  file: File;
  url: string;
}

interface PhotoCaptureDialogProps {
  open: boolean;
  busy?: boolean;
  onClose: () => void;
  onSubmit: (file: File) => void;
}

/**
 * Chụp ảnh bằng camera hệ điều hành hoặc chọn nhiều ảnh từ thư viện,
 * sau đó gộp thành một tệp PDF để tải lên như một văn bản.
 */
export function PhotoCaptureDialog({
  open,
  busy,
  onClose,
  onSubmit,
}: PhotoCaptureDialogProps) {
  const toast = useToast();
  const cameraInput = useRef<HTMLInputElement>(null);
  const libraryInput = useRef<HTMLInputElement>(null);
  const urlsRef = useRef<string[]>([]);
  const [items, setItems] = useState<PhotoItem[]>([]);
  const [name, setName] = useState(() => defaultPdfFileName());
  const [merging, setMerging] = useState(false);

  // Thu hồi object URL khi component bị gỡ để tránh rò rỉ bộ nhớ.
  useEffect(() => {
    return () => {
      urlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      urlsRef.current = [];
    };
  }, []);

  const reset = () => {
    urlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    urlsRef.current = [];
    setItems([]);
    setName(defaultPdfFileName());
  };

  const addFiles = (files: File[]) => {
    const accepted: PhotoItem[] = [];

    for (const file of files) {
      // Một số camera/Android trả MIME rỗng; vẫn nhận nếu đuôi là ảnh.
      const looksLikeImage =
        file.type.startsWith('image/') ||
        /\.(jpe?g|png|webp|gif|bmp|heic|heif)$/i.test(file.name);

      if (!looksLikeImage) {
        toast.error(`${file.name}: chỉ nhận tệp ảnh.`);
        continue;
      }

      if (file.size > MAX_UPLOAD_BYTES) {
        toast.error(`${file.name}: vượt quá 25 MB.`);
        continue;
      }

      const url = URL.createObjectURL(file);
      urlsRef.current.push(url);
      accepted.push({
        id: `${file.name}-${file.lastModified}-${Math.random().toString(36).slice(2)}`,
        file,
        url,
      });
    }

    if (accepted.length) {
      setItems((current) => [...current, ...accepted]);
    }
  };

  const removeItem = (id: string) => {
    const item = items.find((entry) => entry.id === id);
    if (!item) return;

    URL.revokeObjectURL(item.url);
    urlsRef.current = urlsRef.current.filter((url) => url !== item.url);
    setItems((current) => current.filter((entry) => entry.id !== id));
  };

  const handleClose = () => {
    if (merging || busy) return;
    reset();
    onClose();
  };

  const handleMerge = async () => {
    if (!items.length) return;

    setMerging(true);

    try {
      const pdf = await imagesToPdf(
        items.map((item) => item.file),
        name,
      );

      if (pdf.size > MAX_UPLOAD_BYTES) {
        toast.error('Tệp PDF vượt quá 25 MB. Hãy bớt ảnh rồi thử lại.');
        return;
      }

      onSubmit(pdf);
      reset();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : 'Không tạo được tệp PDF.',
      );
    } finally {
      setMerging(false);
    }
  };

  return (
    <Modal
      open={open}
      title="Chụp / chọn ảnh"
      onClose={handleClose}
      width="max-w-2xl"
      footer={
        <>
          <Button
            variant="outline"
            onClick={handleClose}
            disabled={merging || busy}
          >
            Hủy
          </Button>
          <Button
            onClick={handleMerge}
            loading={merging || busy}
            disabled={!items.length}
            icon={<FileText size={16} />}
          >
            Tạo 1 tệp PDF ({items.length} ảnh)
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap gap-2">
          <Button
            icon={<Camera size={16} />}
            onClick={() => cameraInput.current?.click()}
            disabled={merging || busy}
          >
            Chụp ảnh
          </Button>
          <Button
            variant="outline"
            icon={<Images size={16} />}
            onClick={() => libraryInput.current?.click()}
            disabled={merging || busy}
          >
            Chọn từ thư viện
          </Button>
        </div>

        <p className="text-ink-muted m-0 text-[12px] leading-relaxed">
          Chụp hoặc chọn nhiều ảnh. Hệ thống sẽ gộp thành một tệp PDF để tải lên
          như một văn bản.
        </p>

        <FormRow
          label="Tên tệp PDF"
          htmlFor="photo-pdf-name"
          hint="Để trống sẽ dùng tên mặc định. Đuôi .pdf được tự thêm nếu thiếu."
        >
          <Input
            id="photo-pdf-name"
            value={name}
            maxLength={255}
            disabled={merging || busy}
            onChange={(event) => setName(event.target.value)}
          />
        </FormRow>

        {items.length ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {items.map((item, index) => (
              <div
                key={item.id}
                className="border-line bg-page relative overflow-hidden rounded-lg border"
              >
                <img
                  src={item.url}
                  alt={`Ảnh ${index + 1}`}
                  className="h-32 w-full object-cover"
                />
                <span className="absolute top-1 left-1 rounded bg-black/60 px-1.5 py-0.5 text-[11px] font-medium text-white">
                  {index + 1}
                </span>
                <button
                  type="button"
                  aria-label={`Xóa ảnh ${index + 1}`}
                  onClick={() => removeItem(item.id)}
                  disabled={merging || busy}
                  className="absolute top-1 right-1 rounded bg-black/60 p-1 text-white hover:bg-red-600 disabled:opacity-50"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="border-line-strong text-ink-muted flex flex-col items-center gap-2 rounded-lg border-2 border-dashed px-4 py-10 text-center">
            <Images size={32} />
            <p className="m-0 text-sm">
              Chưa có ảnh nào. Bấm “Chụp ảnh” hoặc “Chọn từ thư viện”.
            </p>
          </div>
        )}

        <input
          ref={cameraInput}
          type="file"
          accept="image/*"
          capture="environment"
          className="sr-only"
          aria-label="Chụp ảnh bằng camera"
          onChange={(event) => {
            addFiles(Array.from(event.target.files ?? []));
            event.target.value = '';
          }}
        />
        <input
          ref={libraryInput}
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          aria-label="Chọn ảnh từ thư viện"
          onChange={(event) => {
            addFiles(Array.from(event.target.files ?? []));
            event.target.value = '';
          }}
        />
      </div>
    </Modal>
  );
}
