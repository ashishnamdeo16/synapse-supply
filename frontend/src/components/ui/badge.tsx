import * as React from 'react'
import { cn } from '@/lib/utils'

const Badge = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & { variant?: 'default' | 'secondary' | 'destructive' | 'outline' | 'success' | 'warning' }
>(({ className, variant = 'default', ...props }, ref) => {
  const variants = {
    default: 'bg-[#22C55E]/15 text-[var(--color-primary)] border border-[#22C55E]/20',
    secondary: 'bg-[var(--color-surface)] text-[var(--color-secondary-foreground)] border border-[var(--color-border)]',
    destructive: 'bg-red-500/15 text-red-400 border border-red-500/20',
    outline: 'border border-[var(--color-border)] text-[var(--color-foreground)]',
    success: 'bg-[#10B981]/15 text-[#10B981] border border-[#10B981]/20',
    warning: 'bg-amber-500/15 text-amber-400 border border-amber-500/20',
  }
  return (
    <div
      ref={ref}
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors',
        variants[variant],
        className,
      )}
      {...props}
    />
  )
})
Badge.displayName = 'Badge'

export { Badge }
