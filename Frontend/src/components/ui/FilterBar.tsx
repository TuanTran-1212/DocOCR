import type { ReactNode } from 'react'
import { X } from 'lucide-react'
import { Button } from './Button'

interface FilterBarProps {
  children: ReactNode
  actions?: ReactNode
  hasFilter?: boolean
  onClear?: () => void
  className?: string
}

export function FilterBar({
  children,
  actions,
  hasFilter = false,
  onClear,
  className = '',
}: FilterBarProps) {
  return (
    <div
      className={`flex w-full flex-wrap items-center gap-3 ${className}`}
    >
      {children}
      {hasFilter && onClear && (
        <Button
          variant="ghost"
          size="sm"
          icon={<X size={14} />}
          onClick={onClear}
        >
          Xóa bộ lọc
        </Button>
      )}
      {actions && (
        <div className="ml-auto flex flex-wrap items-center gap-2">
          {actions}
        </div>
      )}
    </div>
  )
}
