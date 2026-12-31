import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { CheckCircle2, Info, XCircle } from 'lucide-react'

type ToastKind = 'success' | 'error' | 'info'

interface ToastItem {
  id: number
  kind: ToastKind
  message: string
}

interface ToastApi {
  success: (message: string) => void
  error: (message: string) => void
  info: (message: string) => void
}

const ToastContext = createContext<ToastApi | null>(null)

const TOAST_ICON = { success: CheckCircle2, error: XCircle, info: Info }
const TOAST_COLOR = {
  success: 'text-st-confirmed-fg',
  error: 'text-danger',
  info: 'text-primary',
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])
  const sequence = useRef(0)

  const push = useCallback((kind: ToastKind, message: string) => {
    const id = sequence.current + 1
    sequence.current = id

    setItems((previousItems) => [...previousItems, { id, kind, message }])

    setTimeout(() => {
      setItems((previousItems) =>
        previousItems.filter((toast) => toast.id !== id),
      )
    }, 4000)
  }, [])

  const api = useMemo<ToastApi>(
    () => ({
      success: (message) => push('success', message),
      error: (message) => push('error', message),
      info: (message) => push('info', message),
    }),
    [push],
  )

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        className="fixed top-4 right-4 left-4 z-100 flex flex-col gap-2 sm:right-4 sm:left-auto sm:w-80"
        aria-live="polite"
      >
        {items.map((toast) => {
          const Icon = TOAST_ICON[toast.kind]

          return (
            <div
              key={toast.id}
              className="flex items-start gap-2 rounded-lg border border-line bg-surface p-3 shadow-lg"
            >
              <Icon
                size={18}
                className={`mt-0.5 shrink-0 ${TOAST_COLOR[toast.kind]}`}
              />
              <p className="text-sm">{toast.message}</p>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast(): ToastApi {
  const context = useContext(ToastContext)

  if (!context) {
    throw new Error('useToast phải được dùng bên trong <ToastProvider>')
  }

  return context
}
