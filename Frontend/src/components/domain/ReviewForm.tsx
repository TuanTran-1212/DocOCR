import { useState, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { AlertTriangle, CheckCircle2, Save } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { FormRow, Input, Select, Textarea } from '@/components/ui/Field';
import { ConfidenceBar } from '@/components/domain/ConfidenceBar';
import { FIELDS_BY_TYPE } from '@/constants/fields';
import { TYPE_LABEL, TYPE_ORDER } from '@/constants/labels';
import { useConfidenceThresholds } from '@/hooks/useConfidenceThresholds';
import type { DocumentItem, DocumentType } from '@/types';

export interface ReviewValues {
  documentType: DocumentType;
  fields: Record<string, string>;
}

export type FormMode = 'review' | 'manual';

interface ReviewFormProps {
  doc: DocumentItem;
  mode: FormMode;
  canEdit: boolean; // false khi văn bản đã xóa hoặc người dùng không có quyền sửa
  busy: boolean;
  onSaveDraft: (values: ReviewValues) => void;
  onConfirm: (values: ReviewValues) => void;
  onSubmitManual: (values: ReviewValues) => void;
  onCancelManual: () => void;
}

const DATE_PATTERN = /^(0?[1-9]|[12]\d|3[01])\/(0?[1-9]|1[0-2])\/\d{4}$/;

function initialValues(
  document: DocumentItem,
  mode: FormMode,
): ReviewValues {
  const fields: Record<string, string> = {};

  // Khi nhập tay, các trường đều rỗng; khi rà soát, lấy giá trị đã lưu (nếu có) hoặc rỗng.
  for (const config of FIELDS_BY_TYPE[document.documentType]) {
    const savedField = document.fields.find(
      (field) => field.key === config.key,
    );

    fields[config.key] =
      mode === 'manual' ? '' : (savedField?.value ?? '');
  }

  return { documentType: document.documentType, fields };
}

// Component được remount (bằng `key` ở trang cha) khi đổi văn bản, đổi trạng thái hoặc "Tải lại bản mới nhất".
export function ReviewForm({
  doc,
  mode,
  canEdit,
  busy,
  onSaveDraft,
  onConfirm,
  onSubmitManual,
  onCancelManual,
}: ReviewFormProps) {
  const [unlocked, setUnlocked] = useState(false);
  const thresholds = useConfidenceThresholds();
  const isConfirmed = doc.status === 'Confirmed' && mode === 'review';
  const editable = canEdit && (mode === 'manual' || !isConfirmed || unlocked);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, dirtyFields },
  } = useForm<ReviewValues>({ defaultValues: initialValues(doc, mode) });

  const documentType = watch('documentType');
  const fieldConfigs = FIELDS_BY_TYPE[documentType];
  const warnBelow = thresholds.classifyMedium;
  const dirtyFieldMap = dirtyFields.fields as
    | Record<string, boolean>
    | undefined;

  let footerActions: ReactNode = null;

  if (mode === 'manual' && editable) {
    footerActions = (
      <>
        <Button variant="outline" onClick={onCancelManual} disabled={busy}>
          Hủy
        </Button>
        <Button
          icon={<Save size={16} />}
          loading={busy}
          onClick={handleSubmit(onSubmitManual)}
        >
          Lưu và chuyển sang chờ xác nhận
        </Button>
      </>
    );
  } else if (isConfirmed && !unlocked) {
    footerActions = canEdit ? (
      <Button variant="outline" onClick={() => setUnlocked(true)}>
        Chỉnh sửa
      </Button>
    ) : null;
  } else if (editable) {
    footerActions = (
      <>
        <Button
          variant="outline"
          icon={<Save size={16} />}
          disabled={busy}
          onClick={handleSubmit(onSaveDraft)}
        >
          {isConfirmed ? 'Lưu thay đổi' : 'Lưu nháp'}
        </Button>
        {!isConfirmed && (
          <Button
            icon={<CheckCircle2 size={16} />}
            loading={busy}
            onClick={handleSubmit(onConfirm)}
          >
            Xác nhận
          </Button>
        )}
      </>
    );
  }

  return (
    <form noValidate onSubmit={(event) => event.preventDefault()}>
      {mode === 'review' && (
        <>
          <p className="text-ink-muted m-0 mb-3 px-1 text-[11px]">
            Kết quả cuối cùng để rà soát và xác nhận
          </p>
          <ConfidenceBar
            value={doc.confidence}
            label="Độ tin cậy kết quả"
            className="mb-4"
          />
        </>
      )}
      <FormRow
        label="Loại văn bản"
        htmlFor="documentType"
        hint={
          documentType !== doc.documentType
            ? 'Đổi loại sẽ đổi danh sách trường bên dưới.'
            : undefined
        }
      >
        <Select
          id="documentType"
          disabled={!editable}
          {...register('documentType')}
        >
          {TYPE_ORDER.map((typeOption) => (
            <option key={typeOption} value={typeOption}>
              {TYPE_LABEL[typeOption]}
            </option>
          ))}
        </Select>
      </FormRow>

      <div className="border-line my-4 border-t" />

      {fieldConfigs.map((config) => {
        const savedField = doc.fields.find(
          (field) => field.key === config.key,
        );
        const needsReview =
          mode === 'review' &&
          savedField?.source === 'OCR' &&
          savedField.confidence < warnBelow;
        const hasChanged = !!dirtyFieldMap?.[config.key];
        const fieldError = errors.fields?.[config.key]?.message;
        const fieldId = `field-${config.key}`;
        const rules = {
          validate: (value: string) => {
            const isInvalidDate =
              config.kind === 'date' &&
              value.trim() !== '' &&
              !DATE_PATTERN.test(value.trim());

            return isInvalidDate
              ? 'Ngày không hợp lệ, dùng dd/mm/yyyy.'
              : true;
          },
        };

        return (
          <FormRow
            key={config.key}
            label={config.label}
            htmlFor={fieldId}
            error={fieldError}
            hint={
              <span className="flex flex-wrap items-center gap-2">
                {needsReview && (
                  <span className="bg-cf-mid-bg text-cf-mid-fg inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-medium">
                    <AlertTriangle size={12} /> Cần kiểm tra
                  </span>
                )}
                {mode === 'manual' && <span>Nguồn: Nhập tay</span>}
                {mode === 'review' &&
                  savedField?.source === 'Nhập tay' && (
                    <span>Nguồn: Nhập tay</span>
                  )}
                {mode === 'review' &&
                  hasChanged &&
                  savedField?.ocrValue && (
                    <span>
                      Giá trị OCR gốc: “{savedField.ocrValue}”
                    </span>
                  )}
              </span>
            }
          >
            {config.multiline ? (
              <Textarea
                id={fieldId}
                disabled={!editable}
                invalid={!!fieldError}
                {...register(`fields.${config.key}`, rules)}
              />
            ) : (
              <Input
                id={fieldId}
                disabled={!editable}
                invalid={!!fieldError}
                {...register(`fields.${config.key}`, rules)}
              />
            )}
          </FormRow>
        );
      })}

      <div className="border-line bg-surface sticky bottom-0 -mx-1 mt-4 flex flex-wrap items-center justify-end gap-2 border-t px-1 py-3">
        {footerActions}
      </div>
    </form>
  );
}
