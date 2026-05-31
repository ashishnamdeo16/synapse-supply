import type { ReactNode } from 'react'
import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

interface LoadingSpinnerProps {
  className?: string
  size?: 'sm' | 'md' | 'lg'
}

export function LoadingSpinner({ className, size = 'md' }: LoadingSpinnerProps) {
  const sizes = { sm: 'h-4 w-4', md: 'h-8 w-8', lg: 'h-12 w-12' }
  return <Loader2 className={cn('animate-spin text-[var(--color-primary)]', sizes[size], className)} />
}

export function LoadingPage() {
  return (
    <div className="flex h-64 flex-col items-center justify-center gap-3">
      <LoadingSpinner size="lg" />
      <p className="text-sm text-[var(--color-muted-foreground)]">Loading intelligence...</p>
    </div>
  )
}

export function EmptyState({ title, description, action }: {
  title: string
  description?: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="mb-4 h-12 w-12 rounded-xl bg-[#22C55E]/10 glow-green-sm" />
      <h3 className="text-lg font-semibold">{title}</h3>
      {description && <p className="mt-2 max-w-md text-sm text-[var(--color-muted-foreground)]">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <p className="text-[var(--color-destructive)]">{message}</p>
      {onRetry && (
        <button onClick={onRetry} className="mt-4 text-sm text-[var(--color-primary)] hover:underline">
          Try again
        </button>
      )}
    </div>
  )
}
