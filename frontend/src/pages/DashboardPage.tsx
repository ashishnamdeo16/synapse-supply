import { useQuery } from '@tanstack/react-query'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
} from 'recharts'
import { Package, Truck, AlertTriangle, DollarSign, Bot, TrendingUp } from 'lucide-react'
import { api } from '@/lib/api'
import { formatCurrency } from '@/lib/utils'
import type { DashboardStats } from '@/types'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { KPICard } from '@/components/brand/KPICard'
import { LoadingPage, ErrorState } from '@/components/ui/loading'
import { useApiEnabled } from '@/hooks/useApiEnabled'

const CHART_GREEN = '#22C55E'
const CHART_ACCENT = '#4ADE80'
const CHART_MUTED = '#16A34A'
const PIE_COLORS = ['#22C55E', '#EF4444']

const tooltipStyle = {
  background: '#18181B',
  border: '1px solid #27272A',
  borderRadius: 8,
  boxShadow: '0 0 20px rgba(34, 197, 94, 0.1)',
}

export default function DashboardPage() {
  const apiEnabled = useApiEnabled()

  const { data: stats, isLoading, error, refetch } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: () => api.get<DashboardStats>('/dashboard/stats'),
    enabled: apiEnabled,
  })

  const { data: inventoryTrends } = useQuery({
    queryKey: ['inventory-trends'],
    queryFn: () => api.get<Array<{ name: string; quantity: number; reorder_point: number; value: number }>>('/dashboard/inventory-trends'),
    enabled: apiEnabled,
  })

  const { data: supplierPerformance } = useQuery({
    queryKey: ['supplier-performance'],
    queryFn: () => api.get<Array<{ name: string; reliability_score: number; lead_time_days: number }>>('/dashboard/supplier-performance'),
    enabled: apiEnabled,
  })

  if (isLoading) return <LoadingPage />
  if (error) return <ErrorState message="Failed to load dashboard" onRetry={() => refetch()} />
  if (!stats) return null

  const pieData = [
    { name: 'In Stock', value: stats.total_inventory_items - stats.low_stock_items },
    { name: 'Low Stock', value: stats.low_stock_items },
  ].filter(d => d.value > 0)

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#22C55E] opacity-40" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-[#22C55E]" />
          </span>
          <p className="text-xs font-medium uppercase tracking-widest text-[var(--color-primary)]">Live Intelligence</p>
        </div>
        <h1 className="mt-1 text-2xl font-bold tracking-tight">Command Center</h1>
        <p className="text-[var(--color-muted-foreground)]">Real-time supply chain overview and agent insights</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <KPICard title="Inventory Items" value={stats.total_inventory_items} icon={Package} trend="neutral" trendLabel="Tracked SKUs" />
        <KPICard title="Active Suppliers" value={stats.total_suppliers} icon={Truck} trend="up" trendLabel="Connected" />
        <KPICard title="Low Stock" value={stats.low_stock_items} icon={AlertTriangle} alert={stats.low_stock_items > 0} trend={stats.low_stock_items > 0 ? 'down' : 'neutral'} trendLabel={stats.low_stock_items > 0 ? 'Needs attention' : 'All clear'} />
        <KPICard title="Inventory Value" value={formatCurrency(stats.total_inventory_value)} icon={DollarSign} trend="up" trendLabel="Total assets" />
        <KPICard title="Recommendations" value={stats.active_recommendations} icon={Bot} trend="up" trendLabel="Agent output" />
        <KPICard title="Risk Alerts" value={stats.risk_alerts} icon={TrendingUp} alert={stats.risk_alerts > 0} trend={stats.risk_alerts > 0 ? 'down' : 'neutral'} trendLabel={stats.risk_alerts > 0 ? 'Review suppliers' : 'No alerts'} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-[var(--color-border)] bg-[var(--color-card)]/80 backdrop-blur-sm">
          <CardHeader>
            <CardTitle>Inventory Trends</CardTitle>
            <CardDescription>Stock levels vs reorder points</CardDescription>
          </CardHeader>
          <CardContent>
            {inventoryTrends && inventoryTrends.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={inventoryTrends.slice(0, 8)}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#27272A" />
                  <XAxis dataKey="name" tick={{ fill: '#A1A1AA', fontSize: 11 }} angle={-20} textAnchor="end" height={60} />
                  <YAxis tick={{ fill: '#A1A1AA' }} />
                  <Tooltip contentStyle={tooltipStyle} labelStyle={{ color: '#FAFAFA' }} />
                  <Bar dataKey="quantity" fill={CHART_GREEN} name="Quantity" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="reorder_point" fill={CHART_MUTED} name="Reorder Point" radius={[4, 4, 0, 0]} opacity={0.6} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="py-8 text-center text-[var(--color-muted-foreground)]">No inventory data yet</p>
            )}
          </CardContent>
        </Card>

        <Card className="border-[var(--color-border)] bg-[var(--color-card)]/80 backdrop-blur-sm">
          <CardHeader>
            <CardTitle>Supplier Performance</CardTitle>
            <CardDescription>Reliability scores by supplier</CardDescription>
          </CardHeader>
          <CardContent>
            {supplierPerformance && supplierPerformance.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={supplierPerformance}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#27272A" />
                  <XAxis dataKey="name" tick={{ fill: '#A1A1AA', fontSize: 11 }} angle={-20} textAnchor="end" height={60} />
                  <YAxis domain={[0, 100]} tick={{ fill: '#A1A1AA' }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Line type="monotone" dataKey="reliability_score" stroke={CHART_ACCENT} strokeWidth={2} dot={{ fill: CHART_GREEN, r: 4 }} activeDot={{ r: 6, fill: CHART_GREEN }} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <p className="py-8 text-center text-[var(--color-muted-foreground)]">No supplier data yet</p>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {pieData.length > 0 && (
          <Card className="border-[var(--color-border)] bg-[var(--color-card)]/80">
            <CardHeader>
              <CardTitle>Stock Status</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} dataKey="value" label>
                    {pieData.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}

        <Card className="border-[var(--color-border)] bg-[var(--color-card)]/80 lg:col-span-2">
          <CardHeader>
            <CardTitle>Recent Recommendations</CardTitle>
            <CardDescription>Latest agent procurement output</CardDescription>
          </CardHeader>
          <CardContent>
            {stats.recent_recommendations.length > 0 ? (
              <div className="space-y-3">
                {stats.recent_recommendations.map((rec) => (
                  <div key={rec.id} className="flex items-center justify-between rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]/50 p-3 transition-colors hover:border-[#22C55E]/20">
                    <div>
                      <p className="font-medium">{rec.product_name}</p>
                      <p className="text-sm text-[var(--color-muted-foreground)]">
                        Order {rec.purchase_quantity} units · {formatCurrency(rec.estimated_cost)}
                      </p>
                    </div>
                    <Badge variant={rec.risk_category === 'high' ? 'destructive' : rec.risk_category === 'medium' ? 'warning' : 'success'}>
                      {rec.risk_category || 'pending'}
                    </Badge>
                  </div>
                ))}
              </div>
            ) : (
              <p className="py-4 text-center text-[var(--color-muted-foreground)]">
                Run AI Agents to generate recommendations
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
