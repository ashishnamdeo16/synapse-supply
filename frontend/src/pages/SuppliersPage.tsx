import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Search, Pencil, Trash2 } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { api } from '@/lib/api'
import type { Supplier, SupplierListResponse } from '@/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { LoadingPage, ErrorState, EmptyState } from '@/components/ui/loading'

interface SupplierForm {
  name: string
  email: string
  country: string
  lead_time_days: number
  reliability_score: number
  notes: string
}

const emptyForm: SupplierForm = {
  name: '',
  email: '',
  country: '',
  lead_time_days: 7,
  reliability_score: 80,
  notes: '',
}

export default function SuppliersPage() {
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null)
  const [form, setForm] = useState<SupplierForm>(emptyForm)
  const queryClient = useQueryClient()

  const queryParams = new URLSearchParams({ page: String(page), page_size: '20' })
  if (search) queryParams.set('search', search)

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['suppliers', page, search],
    queryFn: () => api.get<SupplierListResponse>(`/suppliers?${queryParams}`),
  })

  const { data: analytics } = useQuery({
    queryKey: ['supplier-analytics'],
    queryFn: () => api.get<{
      total: number
      avg_reliability: number
      avg_lead_time: number
      high_risk_count: number
      by_country: Record<string, number>
    }>('/suppliers/analytics'),
  })

  const createMutation = useMutation({
    mutationFn: (body: SupplierForm) => api.post<Supplier>('/suppliers', body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['suppliers'] })
      setDialogOpen(false)
      setForm(emptyForm)
    },
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, body }: { id: string; body: Partial<SupplierForm> }) =>
      api.patch<Supplier>(`/suppliers/${id}`, body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['suppliers'] })
      setDialogOpen(false)
      setEditingSupplier(null)
      setForm(emptyForm)
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/suppliers/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['suppliers'] }),
  })

  const openCreate = () => {
    setEditingSupplier(null)
    setForm(emptyForm)
    setDialogOpen(true)
  }

  const openEdit = (supplier: Supplier) => {
    setEditingSupplier(supplier)
    setForm({
      name: supplier.name,
      email: supplier.email,
      country: supplier.country,
      lead_time_days: supplier.lead_time_days,
      reliability_score: parseFloat(supplier.reliability_score),
      notes: supplier.notes || '',
    })
    setDialogOpen(true)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (editingSupplier) {
      updateMutation.mutate({ id: editingSupplier.id, body: form })
    } else {
      createMutation.mutate(form)
    }
  }

  const chartData = data?.items.map(s => ({
    name: s.name,
    reliability: parseFloat(s.reliability_score),
    leadTime: s.lead_time_days,
  })) || []

  if (isLoading) return <LoadingPage />
  if (error) return <ErrorState message="Failed to load suppliers" onRetry={() => refetch()} />

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Suppliers</h1>
          <p className="text-[var(--color-muted-foreground)]">Manage and analyze your suppliers</p>
        </div>
        <Button onClick={openCreate}><Plus className="h-4 w-4" /> Add Supplier</Button>
      </div>

      {analytics && analytics.total > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card><CardContent className="p-4"><p className="text-sm text-[var(--color-muted-foreground)]">Total</p><p className="text-2xl font-bold">{analytics.total}</p></CardContent></Card>
          <Card><CardContent className="p-4"><p className="text-sm text-[var(--color-muted-foreground)]">Avg Reliability</p><p className="text-2xl font-bold">{analytics.avg_reliability}%</p></CardContent></Card>
          <Card><CardContent className="p-4"><p className="text-sm text-[var(--color-muted-foreground)]">Avg Lead Time</p><p className="text-2xl font-bold">{analytics.avg_lead_time}d</p></CardContent></Card>
          <Card><CardContent className="p-4"><p className="text-sm text-[var(--color-muted-foreground)]">High Risk</p><p className="text-2xl font-bold text-[var(--color-destructive)]">{analytics.high_risk_count}</p></CardContent></Card>
        </div>
      )}

      {chartData.length > 0 && (
        <Card>
          <CardHeader><CardTitle>Supplier Analytics</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                <XAxis dataKey="name" tick={{ fill: '#a1a1aa', fontSize: 11 }} />
                <YAxis tick={{ fill: '#a1a1aa' }} />
                <Tooltip contentStyle={{ background: '#12121a', border: '1px solid #27272a' }} />
                <Bar dataKey="reliability" fill="#22C55E" name="Reliability %" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-muted-foreground)]" />
        <Input placeholder="Search suppliers..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} className="pl-9" />
      </div>

      {data?.items.length === 0 ? (
        <EmptyState title="No suppliers" description="Add your first supplier to get started." action={<Button onClick={openCreate}><Plus className="h-4 w-4" /> Add Supplier</Button>} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {data?.items.map((supplier) => {
            const score = parseFloat(supplier.reliability_score)
            return (
              <Card key={supplier.id}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-semibold">{supplier.name}</h3>
                      <p className="text-sm text-[var(--color-muted-foreground)]">{supplier.email}</p>
                    </div>
                    <Badge variant={score >= 80 ? 'success' : score >= 60 ? 'warning' : 'destructive'}>
                      {score}%
                    </Badge>
                  </div>
                  <div className="mt-3 space-y-1 text-sm text-[var(--color-muted-foreground)]">
                    <p>{supplier.country} · {supplier.lead_time_days}d lead time</p>
                  </div>
                  <div className="mt-3 flex gap-1">
                    <Button variant="ghost" size="sm" onClick={() => openEdit(supplier)}><Pencil className="h-3 w-3" /> Edit</Button>
                    <Button variant="ghost" size="sm" onClick={() => deleteMutation.mutate(supplier.id)}><Trash2 className="h-3 w-3 text-[var(--color-destructive)]" /> Delete</Button>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingSupplier ? 'Edit Supplier' : 'Add Supplier'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2"><Label>Name</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
              <div className="space-y-2"><Label>Email</Label><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></div>
              <div className="space-y-2"><Label>Country</Label><Input value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} required /></div>
              <div className="space-y-2"><Label>Lead Time (days)</Label><Input type="number" min={1} value={form.lead_time_days} onChange={(e) => setForm({ ...form, lead_time_days: parseInt(e.target.value) || 1 })} /></div>
              <div className="space-y-2"><Label>Reliability Score (%)</Label><Input type="number" min={0} max={100} value={form.reliability_score} onChange={(e) => setForm({ ...form, reliability_score: parseFloat(e.target.value) || 0 })} /></div>
              <div className="space-y-2 sm:col-span-2"><Label>Notes</Label><Input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
            </div>
            <Button type="submit" className="w-full">{editingSupplier ? 'Update' : 'Create'}</Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
