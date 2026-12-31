import { defaultPdfFileName, sanitizePdfFileName } from '@/utils/fileName';

// A4 theo đơn vị point (1 pt = 1/72 inch).
const A4_WIDTH = 595.28;
const A4_HEIGHT = 841.89;
const PAGE_MARGIN = 24;
const MAX_EDGE = 3000;
const JPEG_QUALITY = 0.9;

interface NormalizedImage {
  bytes: Uint8Array;
  width: number;
  height: number;
}

interface DecodedImage {
  source: CanvasImageSource;
  width: number;
  height: number;
  release: () => void;
}

/**
 * Giải mã ảnh với hai đường: `createImageBitmap` (nhanh, tôn trọng EXIF) và
 * thẻ `<img>` dự phòng cho Safari/mobile cũ không hỗ trợ đầy đủ.
 */
async function decodeImage(file: File): Promise<DecodedImage> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file, {
        imageOrientation: 'from-image',
      });

      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        release: () => bitmap.close(),
      };
    } catch {
      // Thử lại bằng <img> bên dưới.
    }
  }

  const url = URL.createObjectURL(file);

  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () =>
        reject(
          new Error(
            `Không đọc được ảnh “${file.name}”. Hãy thử ảnh JPG hoặc PNG khác.`,
          ),
        );
      element.src = url;
    });

    if (typeof image.decode === 'function') {
      await image.decode().catch(() => undefined);
    }

    return {
      source: image,
      width: image.naturalWidth,
      height: image.naturalHeight,
      release: () => URL.revokeObjectURL(url),
    };
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  }
}

async function normalizeImage(file: File): Promise<NormalizedImage> {
  const decoded = await decodeImage(file);

  try {
    if (!decoded.width || !decoded.height) {
      throw new Error(`Không đọc được kích thước ảnh “${file.name}”.`);
    }

    const scale = Math.min(
      1,
      MAX_EDGE / Math.max(decoded.width, decoded.height),
    );
    const width = Math.max(1, Math.round(decoded.width * scale));
    const height = Math.max(1, Math.round(decoded.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Trình duyệt không hỗ trợ xử lý ảnh.');
    }

    // Nền trắng: ảnh PNG có alpha khi nén JPEG sẽ bị đen nếu không tô nền.
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, width, height);
    context.drawImage(decoded.source, 0, 0, width, height);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY),
    );

    if (!blob) {
      throw new Error('Không thể nén ảnh để tạo PDF.');
    }

    return {
      bytes: new Uint8Array(await blob.arrayBuffer()),
      width,
      height,
    };
  } finally {
    decoded.release();
  }
}

/**
 * Ghép nhiều ảnh thành một PDF nhiều trang A4.
 * Ảnh được chuẩn hóa orientation EXIF, thu nhỏ nếu quá lớn và nén JPEG trước khi nhúng.
 * `name` do người dùng nhập; để trống thì dùng tên mặc định.
 */
export async function imagesToPdf(
  files: File[],
  name?: string,
): Promise<File> {
  if (!files.length) {
    throw new Error('Chưa có ảnh nào để gộp.');
  }

  // Nạp động: pdf-lib chỉ tải khi người dùng thực sự gộp ảnh, không phình bundle chính.
  const { PDFDocument } = await import('pdf-lib');
  const pdf = await PDFDocument.create();

  for (const file of files) {
    const image = await normalizeImage(file);
    const embedded = await pdf.embedJpg(image.bytes);

    // Trang ngang cho ảnh ngang để tránh viền trắng lớn.
    const landscape = image.width > image.height;
    const pageWidth = landscape ? A4_HEIGHT : A4_WIDTH;
    const pageHeight = landscape ? A4_WIDTH : A4_HEIGHT;
    const page = pdf.addPage([pageWidth, pageHeight]);

    const maxWidth = pageWidth - PAGE_MARGIN * 2;
    const maxHeight = pageHeight - PAGE_MARGIN * 2;
    const scale = Math.min(maxWidth / image.width, maxHeight / image.height);
    const width = image.width * scale;
    const height = image.height * scale;

    page.drawImage(embedded, {
      x: (pageWidth - width) / 2,
      y: (pageHeight - height) / 2,
      width,
      height,
    });
  }

  const bytes = await pdf.save();
  const blob = new Blob([bytes as BlobPart], { type: 'application/pdf' });
  const fileName = sanitizePdfFileName(name ?? '') || defaultPdfFileName();

  return new File([blob], fileName, {
    type: 'application/pdf',
  });
}
