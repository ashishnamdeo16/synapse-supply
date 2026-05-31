import { cn } from '@/lib/utils'
import { Brain, Shield, ShoppingCart, Sparkles } from 'lucide-react'

const AGENTS = [
  { id: 'forecast', label: 'Forecast Agent', icon: Brain, description: 'Demand prediction' },
  { id: 'risk', label: 'Risk Agent', icon: Shield, description: 'Supplier analysis' },
  { id: 'procurement', label: 'Procurement Agent', icon: ShoppingCart, description: 'Purchase orders' },
  { id: 'synthesis', label: 'Synthesis', icon: Sparkles, description: 'Final recommendation' },
]

interface AgentWorkflowPipelineProps {
  activeIndex?: number
  isRunning?: boolean
  statuses?: string[]
}

function ConnectionLine({ active, pulsing }: { active?: boolean; pulsing?: boolean }) {
  return (
    <div className="flex h-8 items-center justify-center">
      <svg width="2" height="32" className="overflow-visible">
        <line
          x1="1"
          y1="0"
          x2="1"
          y2="32"
          stroke={active ? '#22C55E' : '#27272A'}
          strokeWidth="2"
          strokeDasharray={pulsing ? '4 4' : undefined}
          className={pulsing ? 'animate-flow' : undefined}
          style={active ? { filter: 'drop-shadow(0 0 4px rgba(34,197,94,0.6))' } : undefined}
        />
      </svg>
    </div>
  )
}

export function AgentWorkflowPipeline({
  activeIndex = -1,
  isRunning = false,
  statuses = [],
}: AgentWorkflowPipelineProps) {
  const getStatus = (index: number) => statuses[index] || 'pending'

  return (
    <div className="flex flex-col items-center py-4">
      {AGENTS.map((agent, index) => {
        const status = getStatus(index)
        const isActive = status === 'running'
        const isComplete = status === 'completed'
        const isFailed = status === 'failed'
        const Icon = agent.icon

        return (
          <div key={agent.id} className="flex w-full max-w-xs flex-col items-center">
            <div
              className={cn(
                'relative flex w-full items-center gap-3 rounded-xl border px-4 py-3 transition-all duration-300',
                isActive && 'border-[#22C55E]/50 bg-[#22C55E]/5 animate-pulse-glow',
                isComplete && 'border-[#22C55E]/30 bg-[#22C55E]/5',
                isFailed && 'border-red-500/30 bg-red-500/5',
                !isActive && !isComplete && !isFailed && 'border-[var(--color-border)] bg-[var(--color-surface)]',
              )}
            >
              {isActive && (
                <span className="absolute -left-px top-1/2 h-8 w-0.5 -translate-y-1/2 rounded-full bg-[#22C55E] shadow-[0_0_8px_#22C55E]" />
              )}
              <div
                className={cn(
                  'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg',
                  isActive || isComplete
                    ? 'bg-[#22C55E]/15 text-[var(--color-primary)] glow-green-sm'
                    : 'bg-[var(--color-muted)]/50 text-[var(--color-muted-foreground)]',
                )}
              >
                <Icon className={cn('h-5 w-5', isActive && 'animate-pulse-dot')} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">{agent.label}</p>
                <p className="text-xs text-[var(--color-muted-foreground)]">{agent.description}</p>
              </div>
              {isActive && (
                <span className="flex h-2 w-2 shrink-0">
                  <span className="absolute inline-flex h-2 w-2 animate-ping rounded-full bg-[#22C55E] opacity-60" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-[#22C55E]" />
                </span>
              )}
              {isComplete && (
                <span className="h-2 w-2 shrink-0 rounded-full bg-[var(--color-success)] shadow-[0_0_6px_#10B981]" />
              )}
            </div>
            {index < AGENTS.length - 1 && (
              <ConnectionLine
                active={isComplete || (isRunning && index <= activeIndex)}
                pulsing={isActive}
              />
            )}
          </div>
        )
      })}
    </div>
  )
}

export function AgentWorkflowPreview() {
  return (
    <div className="relative rounded-2xl border border-[#22C55E]/10 bg-[var(--color-card)]/80 p-6 backdrop-blur-sm glow-green">
      <AgentWorkflowPipeline
        activeIndex={1}
        isRunning
        statuses={['completed', 'running', 'pending', 'pending']}
      />
    </div>
  )
}
