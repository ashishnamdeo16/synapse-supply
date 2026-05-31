import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Play, CheckCircle2, XCircle, Clock, MessageSquare, Send } from 'lucide-react'
import { api } from '@/lib/api'
import { formatCurrency } from '@/lib/utils'
import type { AgentRun, ChatMessage, Recommendation } from '@/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { LoadingSpinner } from '@/components/ui/loading'
import { AgentWorkflowPipeline } from '@/components/brand/AgentWorkflowPipeline'

const SUGGESTED_QUESTIONS = [
  'Which suppliers are risky?',
  'What inventory should be reordered?',
  'What demand changes are expected?',
  'Which supplier should I choose?',
]

const AGENT_NAMES = [
  'Demand Forecast Agent',
  'Supplier Risk Agent',
  'Procurement Agent',
  'Multi-Agent Synthesis',
]

function AgentStatusIcon({ status }: { status: string }) {
  if (status === 'completed') return <CheckCircle2 className="h-4 w-4 text-[var(--color-success)]" />
  if (status === 'failed') return <XCircle className="h-4 w-4 text-[var(--color-destructive)]" />
  if (status === 'running') return <Clock className="h-4 w-4 text-[var(--color-primary)] animate-pulse" />
  return <Clock className="h-4 w-4 text-[var(--color-muted-foreground)]" />
}

export default function AgentsPage() {
  const [chatInput, setChatInput] = useState('')
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([])
  const [chatLoading, setChatLoading] = useState(false)
  const queryClient = useQueryClient()

  const { data: runs } = useQuery({
    queryKey: ['agent-runs'],
    queryFn: () => api.get<AgentRun[]>('/agents/runs'),
    refetchInterval: (query) => {
      const latest = query.state.data?.[0]
      return latest?.status === 'running' ? 2000 : false
    },
  })

  const { data: recommendations } = useQuery({
    queryKey: ['recommendations'],
    queryFn: () => api.get<Recommendation[]>('/agents/recommendations'),
  })

  const runMutation = useMutation({
    mutationFn: () => api.post<AgentRun>('/agents/run'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['agent-runs'] })
      queryClient.invalidateQueries({ queryKey: ['recommendations'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] })
    },
  })

  const latestRun = runs?.[0]
  const isRunning = latestRun?.status === 'running' || runMutation.isPending
  const completedSteps = latestRun?.agent_logs?.filter(l => l.status === 'completed').length || 0
  const totalSteps = 4
  const progress = latestRun?.status === 'completed' ? 100 : (completedSteps / totalSteps) * 100

  const agentStatuses = AGENT_NAMES.map((name) => {
    const log = latestRun?.agent_logs?.find(l => l.agent === name)
    return log?.status || 'pending'
  })

  const activeIndex = agentStatuses.findIndex(s => s === 'running')

  const sendChat = async (message: string) => {
    if (!message.trim()) return
    const userMsg: ChatMessage = { role: 'user', content: message }
    setChatHistory(prev => [...prev, userMsg])
    setChatInput('')
    setChatLoading(true)
    try {
      const response = await api.post<{ response: string; sources: string[] }>('/chat', {
        message,
        history: chatHistory,
      })
      setChatHistory(prev => [...prev, { role: 'assistant', content: response.response }])
    } catch {
      setChatHistory(prev => [...prev, { role: 'assistant', content: 'Sorry, I encountered an error. Please try again.' }])
    } finally {
      setChatLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            {isRunning && (
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#22C55E] opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#22C55E]" />
              </span>
            )}
            <p className="text-xs font-medium uppercase tracking-widest text-[var(--color-primary)]">
              {isRunning ? 'Agents Active' : 'Agent OS'}
            </p>
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">AI Agent Pipeline</h1>
          <p className="text-[var(--color-muted-foreground)]">Autonomous multi-agent supply chain intelligence</p>
        </div>
        <Button
          onClick={() => runMutation.mutate()}
          disabled={isRunning}
          className="glow-green-sm"
        >
          {isRunning ? (
            <><LoadingSpinner size="sm" /> Running Pipeline...</>
          ) : (
            <><Play className="h-4 w-4" /> Run Pipeline</>
          )}
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div className="grid gap-6 md:grid-cols-2">
            <Card className="border-[var(--color-border)] bg-[var(--color-card)]/80 md:col-span-1">
              <CardHeader>
                <CardTitle className="text-base">Agent Network</CardTitle>
                <CardDescription>Live pipeline status</CardDescription>
              </CardHeader>
              <CardContent>
                <AgentWorkflowPipeline
                  activeIndex={activeIndex}
                  isRunning={isRunning}
                  statuses={agentStatuses}
                />
              </CardContent>
            </Card>

            <Card className="border-[var(--color-border)] bg-[var(--color-card)]/80">
              <CardHeader>
                <CardTitle className="text-base">Execution Log</CardTitle>
                <CardDescription>
                  {latestRun?.completed_at
                    ? new Date(latestRun.completed_at).toLocaleString()
                    : isRunning ? 'In progress...' : 'Awaiting run'}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {latestRun ? (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <Badge variant={latestRun.status === 'completed' ? 'success' : latestRun.status === 'failed' ? 'destructive' : 'warning'}>
                        {latestRun.status}
                      </Badge>
                      <span className="text-sm font-medium text-[var(--color-primary)]">{Math.round(progress)}%</span>
                    </div>
                    <Progress value={progress} />
                    <div className="max-h-64 space-y-2 overflow-y-auto">
                      {latestRun.agent_logs?.map((log, i) => (
                        <div
                          key={i}
                          className="flex items-start gap-3 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)]/50 p-3"
                        >
                          <AgentStatusIcon status={log.status} />
                          <div>
                            <p className="text-sm font-medium">{log.agent}</p>
                            <p className="text-xs text-[var(--color-muted-foreground)]">{log.message}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="py-8 text-center text-sm text-[var(--color-muted-foreground)]">
                    Click "Run Pipeline" to activate agents
                  </p>
                )}
              </CardContent>
            </Card>
          </div>

          {latestRun?.results?.final_summary && (
            <Card className="border-[#22C55E]/20 bg-[var(--color-card)]/80 glow-green-sm">
              <CardHeader>
                <CardTitle className="text-base">Final Recommendation</CardTitle>
              </CardHeader>
              <CardContent>
                <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-[var(--color-muted-foreground)]">
                  {latestRun.results.final_summary}
                </pre>
              </CardContent>
            </Card>
          )}

          {recommendations && recommendations.length > 0 && (
            <Card className="border-[var(--color-border)] bg-[var(--color-card)]/80">
              <CardHeader><CardTitle>Procurement Output</CardTitle></CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {recommendations.slice(0, 5).map((rec) => (
                    <div key={rec.id} className="flex items-center justify-between rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]/50 p-3 hover:border-[#22C55E]/20">
                      <div>
                        <p className="font-medium">{rec.product_name}</p>
                        <p className="text-sm text-[var(--color-muted-foreground)]">
                          {rec.purchase_quantity} units · {formatCurrency(rec.estimated_cost)} · {rec.preferred_supplier}
                        </p>
                      </div>
                      <Badge variant={rec.risk_category === 'high' ? 'destructive' : rec.risk_category === 'medium' ? 'warning' : 'success'}>
                        {rec.risk_category}
                      </Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        <Card className="flex flex-col border-[var(--color-border)] bg-[var(--color-card)]/80">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <MessageSquare className="h-4 w-4 text-[var(--color-primary)]" />
              AI Assistant
            </CardTitle>
            <CardDescription>Natural language supply chain queries</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-1 flex-col">
            <div className="mb-4 max-h-80 flex-1 space-y-3 overflow-y-auto">
              {chatHistory.length === 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-medium uppercase tracking-wider text-[var(--color-muted-foreground)]">Suggested queries</p>
                  {SUGGESTED_QUESTIONS.map((q) => (
                    <button
                      key={q}
                      onClick={() => sendChat(q)}
                      className="block w-full rounded-lg border border-[var(--color-border)] p-2.5 text-left text-sm transition-all hover:border-[#22C55E]/30 hover:bg-[#22C55E]/5"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              )}
              {chatHistory.map((msg, i) => (
                <div
                  key={i}
                  className={`rounded-xl p-3 text-sm ${
                    msg.role === 'user'
                      ? 'ml-4 border border-[#22C55E]/20 bg-[#22C55E]/10'
                      : 'mr-4 bg-[var(--color-surface)] text-[var(--color-muted-foreground)]'
                  }`}
                >
                  {msg.content}
                </div>
              ))}
              {chatLoading && <LoadingSpinner size="sm" />}
            </div>
            <form
              onSubmit={(e) => { e.preventDefault(); sendChat(chatInput) }}
              className="flex gap-2"
            >
              <Input
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Ask about suppliers, inventory..."
                disabled={chatLoading}
              />
              <Button type="submit" size="icon" disabled={chatLoading} className="shrink-0 glow-green-sm">
                <Send className="h-4 w-4" />
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
