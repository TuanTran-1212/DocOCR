import {
  forwardRef,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';

const BASE_INPUT_CLASS =
  'w-full text-ink-muted border border-line placeholder:text-ink-muted rounded-ctl bg-surface px-3 text-sm disabled:bg-page ';

export const Input = forwardRef<
  HTMLInputElement,
  InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }
>(function Input({ className = '', invalid, ...inputProps }, ref) {
  const inputClass = `${BASE_INPUT_CLASS} h-9 ${
    invalid ? 'border-danger' : ''
  } ${className}`;

  return <input ref={ref} className={inputClass} {...inputProps} />;
});

export const Textarea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }
>(function Textarea({ className = '', invalid, ...textareaProps }, ref) {
  const textareaClass = `${BASE_INPUT_CLASS} min-h-20 py-2 ${
    invalid ? 'border-danger' : ''
  } ${className}`;

  return <textarea ref={ref} className={textareaClass} {...textareaProps} />;
});

export const Select = forwardRef<
  HTMLSelectElement,
  SelectHTMLAttributes<HTMLSelectElement>
>(function Select({ className = '', ...selectProps }, ref) {
  const selectClass = `${BASE_INPUT_CLASS} h-9 pr-8 ${className}`;

  return <select ref={ref} className={selectClass} {...selectProps} />;
});

export function Checkbox({
  checked,
  onChange,
  label,
  indeterminate,
  disabled,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string; // dùng cho aria-label
  indeterminate?: boolean;
  disabled?: boolean;
}) {
  return (
    <input
      type="checkbox"
      aria-label={label}
      checked={checked}
      disabled={disabled}
      ref={(element) => {
        if (element) {
          element.indeterminate = !!indeterminate && !checked;
        }
        // nếu checked thì bỏ indeterminate (dấu -) (click all nhưng bỏ chọn 1 item thì sẽ chuyển từ dấu check sang dấu -)
      }}
      onChange={(event) => onChange(event.target.checked)}
      onClick={(event) => event.stopPropagation()}
      className="accent-primary size-4 cursor-pointer"
    />
  );
}

export function FormRow({
  label,
  htmlFor,
  error,
  hint,
  children,
}: {
  label: string;
  htmlFor?: string;
  error?: string;
  hint?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="mb-3">
      <label
        htmlFor={htmlFor}
        className="text-ink mb-1 block text-[13px] font-medium"
      >
        {label}
      </label>
      {children}
      {hint && <p className="text-ink-muted m-0 mt-1 text-xs">{hint}</p>}
      {error && (
        <p role="alert" className="text-danger m-0 mt-1 text-xs">
          {error}
        </p>
      )}
    </div>
  );
}
