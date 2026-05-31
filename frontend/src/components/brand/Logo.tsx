import { cn } from '@/lib/utils'

interface LogoProps {
  size?: 'sm' | 'md' | 'lg'
  showText?: boolean
  collapsed?: boolean
  className?: string
}

const sizes = {
  sm: 'h-7 w-7',
  md: 'h-9 w-9',
  lg: 'h-12 w-12',
}

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('shrink-0', className)}
      aria-hidden
    >
      <defs>
        <linearGradient id="logoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#4ADE80" />
          <stop offset="100%" stopColor="#16A34A" />
        </linearGradient>
        <filter id="logoGlow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="1" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <g filter="url(#logoGlow)">
        <circle cx="8" cy="8" r="2.5" fill="url(#logoGrad)" opacity="0.9" />
        <circle cx="24" cy="8" r="2" fill="url(#logoGrad)" opacity="0.7" />
        <circle cx="16" cy="16" r="3" fill="url(#logoGrad)" />
        <circle cx="8" cy="24" r="2" fill="url(#logoGrad)" opacity="0.7" />
        <circle cx="24" cy="24" r="2.5" fill="url(#logoGrad)" opacity="0.9" />
        <path d="M8 8 L16 16 L8 24" stroke="url(#logoGrad)" strokeWidth="1.2" strokeLinecap="round" fill="none" opacity="0.85" />
        <path d="M24 8 L16 16 L24 24" stroke="url(#logoGrad)" strokeWidth="1.2" strokeLinecap="round" fill="none" opacity="0.85" />
        <path d="M8 8 L24 8" stroke="url(#logoGrad)" strokeWidth="0.8" strokeLinecap="round" opacity="0.35" />
        <path d="M8 24 L24 24" stroke="url(#logoGrad)" strokeWidth="0.8" strokeLinecap="round" opacity="0.35" />
      </g>
    </svg>
  )
}

export function Logo({ size = 'md', showText = true, collapsed = false, className }: LogoProps) {
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <div
        className={cn(
          'flex items-center justify-center rounded-xl bg-[#22C55E]/10 glow-green-sm',
          sizes[size],
        )}
      >
        <LogoMark className={size === 'sm' ? 'h-5 w-5' : size === 'md' ? 'h-6 w-6' : 'h-8 w-8'} />
      </div>
      {showText && !collapsed && (
        <div className="min-w-0">
          <h1 className="text-base font-semibold tracking-tight text-[var(--color-foreground)]">
            Synapse<span className="text-[var(--color-primary)]">Supply</span>
          </h1>
          <p className="text-[10px] font-medium uppercase tracking-widest text-[var(--color-muted-foreground)]">
            AI Supply Chain OS
          </p>
        </div>
      )}
    </div>
  )
}
