import { Link } from 'react-router-dom'
import { ArrowRight, BarChart3, Bot, Shield, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Logo } from '@/components/brand/Logo'
import { NetworkBackground } from '@/components/brand/NetworkBackground'
import { AgentWorkflowPreview } from '@/components/brand/AgentWorkflowPipeline'

const features = [
  {
    icon: Bot,
    title: 'Autonomous Agent Pipeline',
    description: 'Multi-agent CrewAI workflow orchestrates forecasting, risk analysis, and procurement autonomously.',
  },
  {
    icon: BarChart3,
    title: 'Predictive Intelligence',
    description: 'Prophet and ML models deliver demand forecasts with confidence scores and reorder signals.',
  },
  {
    icon: Shield,
    title: 'Risk Intelligence',
    description: 'Real-time supplier risk scoring across reliability, lead times, and delivery performance.',
  },
  {
    icon: Sparkles,
    title: 'Smart Procurement',
    description: 'AI-generated purchase orders with cost optimization and supplier selection.',
  },
]

const stats = [
  { value: '3', label: 'AI Agents' },
  { value: '24/7', label: 'Autonomous' },
  { value: '100%', label: 'Free Tier' },
  { value: '<1s', label: 'Insights' },
]

export default function LandingPage() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-[var(--color-background)]">
      <NetworkBackground nodeCount={50} opacity={0.35} />
      <div className="bg-radial-glow pointer-events-none absolute inset-0" />
      <div className="bg-grid pointer-events-none absolute inset-0 opacity-50" />

      <header className="relative z-10 border-b border-[var(--color-border)]/50 bg-[var(--color-background)]/60 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <Logo size="md" />
          <div className="flex gap-3">
            <Link to="/login">
              <Button variant="ghost">Sign In</Button>
            </Link>
            <Link to="/login">
              <Button className="glow-green-sm">Get Started</Button>
            </Link>
          </div>
        </div>
      </header>

      <section className="relative z-10 mx-auto max-w-6xl px-4 pb-16 pt-20 md:pt-28">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div className="animate-fade-in-up text-center lg:text-left">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#22C55E]/20 bg-[#22C55E]/5 px-4 py-1.5 text-sm text-[var(--color-primary)] glow-green-sm">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#22C55E] opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#22C55E]" />
              </span>
              AI-Native Supply Chain OS
            </div>
            <h1 className="text-4xl font-bold leading-tight tracking-tight md:text-5xl lg:text-[3.25rem]">
              Autonomous AI Agents for{' '}
              <span className="bg-gradient-to-r from-[#4ADE80] to-[#16A34A] bg-clip-text text-transparent glow-text">
                Modern Supply Chains
              </span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-[var(--color-muted-foreground)] lg:mx-0 mx-auto">
              SynapseSupply is the intelligence layer for enterprise procurement — autonomous agents
              that forecast demand, assess supplier risk, and execute procurement decisions at machine speed.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-4 lg:justify-start">
              <Link to="/login">
                <Button size="lg" className="glow-green-sm px-8">
                  Launch Platform <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/login">
                <Button size="lg" variant="outline" className="border-[#22C55E]/20">
                  View Demo
                </Button>
              </Link>
            </div>
            <div className="mt-12 grid grid-cols-4 gap-4 border-t border-[var(--color-border)]/50 pt-8">
              {stats.map(({ value, label }) => (
                <div key={label}>
                  <p className="text-xl font-bold text-[var(--color-primary)]">{value}</p>
                  <p className="text-xs text-[var(--color-muted-foreground)]">{label}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="animate-fade-in-up hidden lg:block" style={{ animationDelay: '0.15s' }}>
            <AgentWorkflowPreview />
          </div>
        </div>
      </section>

      <section className="relative z-10 mx-auto max-w-6xl px-4 py-20">
        <div className="mb-12 text-center">
          <h2 className="text-2xl font-bold md:text-3xl">Enterprise-grade AI infrastructure</h2>
          <p className="mt-2 text-[var(--color-muted-foreground)]">
            Built for teams that need autonomous supply chain intelligence
          </p>
        </div>
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {features.map(({ icon: Icon, title, description }, i) => (
            <Card
              key={title}
              className="group border-[var(--color-border)] bg-[var(--color-card)]/60 backdrop-blur-sm transition-all duration-300 hover:border-[#22C55E]/20 hover:glow-green-sm"
              style={{ animationDelay: `${i * 0.1}s` }}
            >
              <CardHeader>
                <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-[#22C55E]/10 text-[var(--color-primary)] transition-colors group-hover:bg-[#22C55E]/15 group-hover:glow-green-sm">
                  <Icon className="h-5 w-5" />
                </div>
                <CardTitle className="text-base">{title}</CardTitle>
                <CardDescription className="leading-relaxed">{description}</CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
      </section>

      <section className="relative z-10 border-t border-[var(--color-border)]/50 bg-[var(--color-surface)]/30 py-16 backdrop-blur-sm">
        <div className="mx-auto max-w-6xl px-4 text-center">
          <h2 className="text-2xl font-bold">Production-ready on free-tier infrastructure</h2>
          <p className="mt-2 text-[var(--color-muted-foreground)]">
            Vercel · Render · Supabase · Groq
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            {['React + TypeScript', 'FastAPI', 'CrewAI', 'Prophet', 'ChromaDB', 'Supabase Auth'].map((tech) => (
              <span
                key={tech}
                className="rounded-full border border-[#22C55E]/10 bg-[var(--color-card)] px-4 py-1.5 text-sm text-[var(--color-muted-foreground)] transition-colors hover:border-[#22C55E]/30 hover:text-[var(--color-primary)]"
              >
                {tech}
              </span>
            ))}
          </div>
        </div>
      </section>

      <footer className="relative z-10 border-t border-[var(--color-border)]/50 py-8 text-center text-sm text-[var(--color-muted-foreground)]">
        © 2026 SynapseSupply — AI infrastructure for supply chain intelligence
      </footer>
    </div>
  )
}
