import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { FileText, Download } from 'lucide-react'
import { api } from '@/lib/api'
import { formatDate } from '@/lib/utils'
import type { Report } from '@/types'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { LoadingPage, ErrorState, EmptyState } from '@/components/ui/loading'

const REPORT_TYPES = [
  { type: 'inventory', label: 'Inventory Report', description: 'Stock levels, values, and low-stock alerts' },
  { type: 'supplier', label: 'Supplier Report', description: 'Supplier performance and risk analysis' },
  { type: 'forecast', label: 'Forecast Report', description: 'Demand predictions and reorder recommendations' },
]

export default function ReportsPage() {
  const [generating, setGenerating] = useState<string | null>(null)
  const queryClient = useQueryClient()

  const { data: reports, isLoading, error, refetch } = useQuery({
    queryKey: ['reports'],
    queryFn: () => api.get<Report[]>('/reports'),
  })

  const generateReport = async (reportType: string, format: string) => {
    setGenerating(`${reportType}-${format}`)
    try {
      await api.post('/reports/generate', { report_type: reportType, format })
      queryClient.invalidateQueries({ queryKey: ['reports'] })
    } finally {
      setGenerating(null)
    }
  }

  const downloadReport = async (reportId: string, format: string) => {
    const token = (await import('@/lib/supabase')).supabase.auth.getSession()
    const session = (await token).data.session
    const API_BASE = import.meta.env.VITE_API_URL || '/api/v1'
    const response = await fetch(`${API_BASE}/reports/${reportId}/download?format=${format}`, {
      headers: session ? { Authorization: `Bearer ${session.access_token}` } : {},
    })
    const blob = await response.blob()
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `report.${format}`
    a.click()
    URL.revokeObjectURL(url)
  }

  if (isLoading) return <LoadingPage />
  if (error) return <ErrorState message="Failed to load reports" onRetry={() => refetch()} />

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Reports</h1>
        <p className="text-[var(--color-muted-foreground)]">Generate and export supply chain reports</p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {REPORT_TYPES.map(({ type, label, description }) => (
          <Card key={type}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <FileText className="h-4 w-4 text-[var(--color-primary)]" />
                {label}
              </CardTitle>
              <CardDescription>{description}</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {(['json', 'csv', 'pdf'] as const).map((fmt) => (
                <Button
                  key={fmt}
                  variant="outline"
                  size="sm"
                  disabled={generating === `${type}-${fmt}`}
                  onClick={() => generateReport(type, fmt)}
                >
                  {generating === `${type}-${fmt}` ? 'Generating...' : fmt.toUpperCase()}
                </Button>
              ))}
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Generated Reports</CardTitle>
        </CardHeader>
        <CardContent>
          {!reports || reports.length === 0 ? (
            <EmptyState title="No reports yet" description="Generate a report using the cards above." />
          ) : (
            <div className="space-y-3">
              {reports.map((report) => (
                <div key={report.id} className="flex items-center justify-between rounded-lg border border-[var(--color-border)] p-4">
                  <div>
                    <p className="font-medium">{report.title}</p>
                    <p className="text-sm text-[var(--color-muted-foreground)]">
                      {formatDate(report.created_at)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary">{report.report_type}</Badge>
                    {(['csv', 'pdf'] as const).map((fmt) => (
                      <Button key={fmt} variant="ghost" size="sm" onClick={() => downloadReport(report.id, fmt)}>
                        <Download className="h-3 w-3" /> {fmt.toUpperCase()}
                      </Button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
