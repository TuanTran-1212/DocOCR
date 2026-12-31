import type { ButtonHTMLAttributes, ReactNode } from 'react';

type ButtonVariant =
  'primary' | 'outline' | 'outline-danger' | 'ghost' | 'danger';

const VARIANT_CLASS: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-white border-primary hover:bg-primary-hover',
  outline:
    'bg-surface text-primary border-primary hover:bg-primary hover:text-white',
  'outline-danger':
    'bg-surface text-danger border-danger hover:bg-danger hover:text-white',
  ghost:
    'bg-white text-secondary border border-secondary/30 hover:bg-secondary-hover/70 hover:border-line-strong hover:text-ink',
  danger: 'bg-danger text-white border-danger hover:opacity-90',
};
type ButtonSize = 'sm' | 'md' | 'lg';
const SIZE_CLASS: Record<ButtonSize, string> = {
  sm: 'h-8 px-2.5 text-[13px] gap-1.5',
  md: 'h-9 px-3 text-sm gap-2',
  lg: 'h-11 px-4 text-base gap-2',
};
interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: ReactNode;
  loading?: boolean;
}
export function Button({
  variant = 'primary',
  size = 'md',
  icon,
  loading = false,
  disabled,
  className = '',
  children,
  type = 'button',
  ...buttonProps
}: ButtonProps) {
  const buttonClass = `rounded-ctl inline-flex items-center justify-center border p-3 font-medium whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${VARIANT_CLASS[variant]} ${SIZE_CLASS[size]} ${className}`;

  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={buttonClass}
      {...buttonProps}
    >
      {loading ? (
        <span
          className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent"
          aria-hidden
        />
      ) : (
        icon
      )}
      {children}
    </button>
  );
}

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  label: string;
  icon: ReactNode;
  loading?: boolean;
}

export function IconButton({
  variant = 'outline',
  label,
  icon,
  loading = false,
  disabled,
  className = '',
  title,
  ...buttonProps
}: IconButtonProps) {
  const buttonClass = `rounded-ctl inline-flex size-8 shrink-0 items-center justify-center border transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${VARIANT_CLASS[variant]} ${className}`;

  return (
    <button
      type="button"
      aria-label={label}
      title={title ?? label}
      disabled={disabled || loading}
      className={buttonClass}
      {...buttonProps}
    >
      {loading ? (
        <span
          className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent"
          aria-hidden
        />
      ) : (
        icon
      )}
    </button>
  );
}
