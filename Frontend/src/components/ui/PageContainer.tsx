import type { ReactNode } from 'react';

export function PageContainer({ children }: { children: ReactNode }) {
  return (
    <div className="max-w-content mx-auto w-full px-4 pb-6 sm:px-6 lg:px-8">
      {children}
    </div>
  );
}
