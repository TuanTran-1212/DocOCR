import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider } from 'react-router-dom'
import { AuthProvider } from '@/contexts/AuthContext'
import { ThresholdsProvider } from '@/contexts/ThresholdsContext'
import { ToastProvider } from '@/contexts/ToastContext'
import { router } from '@/routes'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, refetchOnWindowFocus: false, staleTime: 5_000 },
  },
})

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <ThresholdsProvider>
          <ToastProvider>
            <RouterProvider router={router} />
          </ToastProvider>
        </ThresholdsProvider>
      </AuthProvider>
    </QueryClientProvider>
  )
}
