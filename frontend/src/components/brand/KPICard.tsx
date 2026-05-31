import { TrendingDown, TrendingUp, Minus } from 'lucide-react'
import { cn } from '@/lib/utils'

interface KPICardProps {
  title: string
  value: string | number
  icon: React.ElementType
  description?: string
  alert?: boolean
  trend?: 'up' | 'down' | 'neutral'
  trendLabel?: string
}

export function KPICard({
  title,
  value,
  icon: Icon,
  description,
  alert,
  trend,
  trendLabel,
}: KPICardProps) {
  return (
    <div className="kpi-card gradient-border relative overflow-hidden rounded-xl">
      <div className="relative p-5">
        <div className="absolute -right-4 -top-4 h-24 w-24 rounded-full bg-[#22C55E]/5 blur-2xl" />
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-xs font-medium uppercase tracking-wider text-[var(--color-muted-foreground)]">
              {title}
            </p>
            <p
              className={cn(
                'text-2xl font-bold tracking-tight',
                alert ? 'text-[var(--color-destructive)]' : 'text-[var(--color-foreground)]',
              )}
            >
              {value}
            </p>
            {description && (
              <p className="text-xs text-[var(--color-muted-foreground)]">{description}</p>
            )}
            {trend && trendLabel && (
              <div className="flex items-center gap-1 pt-1">
                {trend === 'up' && <TrendingUp className="h-3 w-3 text-[var(--color-success)]" />}
                {trend === 'down' && <TrendingDown className="h-3 w-3 text-[var(--color-destructive)]" />}
                {trend === 'neutral' && <Minus className="h-3 w-3 text-[var(--color-muted-foreground)]" />}
                <span
                  className={cn(
                    'text-xs font-medium',
                    trend === 'up' && 'text-[var(--color-success)]',
                    trend === 'down' && 'text-[var(--color-destructive)]',
                    trend === 'neutral' && 'text-[var(--color-muted-foreground)]',
                  )}
                >
                  {trendLabel}
                </span>
              </div>
            )}
          </div>
          <div
            className={cn(
              'rounded-xl p-2.5',
              alert
                ? 'bg-red-500/10 text-[var(--color-destructive)]'
                : 'bg-[#22C55E]/10 text-[var(--color-primary)] glow-green-sm',
            )}
          >
            <Icon className="h-5 w-5" />
          </div>
        </div>
      </div>
    </div>
  )
}
