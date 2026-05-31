import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Search, Upload, Pencil, Trash2 } from 'lucide-react'
import { api } from '@/lib/api'
import { formatCurrency } from '@/lib/utils'
import type { InventoryItem, InventoryListResponse } from '@/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { LoadingPage, ErrorState, EmptyState } from '@/components/ui/loading'
import { useApiEnabled } from '@/hooks/useApiEnabled'

interface InventoryForm {
  product_name: string
  sku: string
  category: string
  quantity: number
  unit_cost: number
  reorder_point: number
}

const emptyForm: InventoryForm = {
  product_name: '',
  sku: '',
  category: '',
  quantity: 0,
  unit_cost: 0,
  reorder_point: 10,
}

export default function InventoryPage() {
  const apiEnabled = useApiEnabled()
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [page, setPage] = useState(1)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null)
  const [form, setForm] = useState<InventoryForm>(emptyForm)
  const queryClient = useQueryClient()

  const queryParams = new URLSearchParams({ page: String(page), page_size: '20' })
  if (search) queryParams.set('search', search)
  if (category) queryParams.set('category', category)

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['inventory', page, search, category],
    queryFn: () => api.get<InventoryListResponse>(`/inventory?${queryParams}`),
    enabled: apiEnabled,
  })

  const { data: categories } = useQuery({
    queryKey: ['inventory-categories'],
    queryFn: () => api.get<string[]>('/inventory/categories'),
    enabled: apiEnabled,
  })

  const createMutation = useMutation({
    mutationFn: (body: InventoryForm) => api.post<InventoryItem>('/inventory', body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory'] })
      setDialogOpen(false)
      setForm(emptyForm)
    },
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, body }: { id: string; body: Partial<InventoryForm> }) =>
      api.patch<InventoryItem>(`/inventory/${id}`, body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory'] })
      setDialogOpen(false)
      setEditingItem(null)
      setForm(emptyForm)
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/inventory/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['inventory'] }),
  })

  const uploadMutation = useMutation({
    mutationFn: (file: File) => api.upload<{ created: number; errors: string[] }>('/inventory/upload', file),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['inventory'] }),
  })

  const openCreate = () => {
    setEditingItem(null)
    setForm(emptyForm)
    setDialogOpen(true)
  }

  const openEdit = (item: InventoryItem) => {
    setEditingItem(item)
    setForm({
      product_name: item.product_name,
      sku: item.sku,
      category: item.category,
      quantity: item.quantity,
      unit_cost: parseFloat(item.unit_cost),
      reorder_point: item.reorder_point,
    })
    setDialogOpen(true)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (editingItem) {
      updateMutation.mutate({ id: editingItem.id, body: form })
    } else {
      createMutation.mutate(form)
    }
  }

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) uploadMutation.mutate(file)
  }

  if (isLoading) return <LoadingPage />
  if (error) return <ErrorState message="Failed to load inventory" onRetry={() => refetch()} />

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Inventory</h1>
          <p className="text-[var(--color-muted-foreground)]">Manage your product inventory</p>
        </div>
        <div className="flex gap-2">
          <label>
            <Button variant="outline" asChild>
              <span><Upload className="h-4 w-4" /> CSV Upload</span>
            </Button>
            <input type="file" accept=".csv" className="hidden" onChange={handleFileUpload} />
          </label>
          <Button onClick={openCreate}><Plus className="h-4 w-4" /> Add Item</Button>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-muted-foreground)]" />
          <Input
            placeholder="Search by name or SKU..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1) }}
            className="pl-9"
          />
        </div>
        <select
          value={category}
          onChange={(e) => { setCategory(e.target.value); setPage(1) }}
          className="h-10 rounded-md border border-[var(--color-input)] bg-[var(--color-background)] px-3 text-sm"
        >
          <option value="">All Categories</option>
          {categories?.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      {data?.items.length === 0 ? (
        <EmptyState
          title="No inventory items"
          description="Add your first product or upload a CSV file to get started."
          action={<Button onClick={openCreate}><Plus className="h-4 w-4" /> Add Item</Button>}
        />
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[var(--color-border)] text-left text-[var(--color-muted-foreground)]">
                    <th className="p-4 font-medium">Product</th>
                    <th className="p-4 font-medium">SKU</th>
                    <th className="p-4 font-medium">Category</th>
                    <th className="p-4 font-medium">Qty</th>
                    <th className="p-4 font-medium">Unit Cost</th>
                    <th className="p-4 font-medium">Status</th>
                    <th className="p-4 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {data?.items.map((item) => (
                    <tr key={item.id} className="border-b border-[var(--color-border)] hover:bg-[var(--color-secondary)]/50">
                      <td className="p-4 font-medium">{item.product_name}</td>
                      <td className="p-4 text-[var(--color-muted-foreground)]">{item.sku}</td>
                      <td className="p-4">{item.category}</td>
                      <td className="p-4">{item.quantity}</td>
                      <td className="p-4">{formatCurrency(item.unit_cost)}</td>
                      <td className="p-4">
                        <Badge variant={item.quantity <= item.reorder_point ? 'destructive' : 'success'}>
                          {item.quantity <= item.reorder_point ? 'Low Stock' : 'In Stock'}
                        </Badge>
                      </td>
                      <td className="p-4">
                        <div className="flex gap-1">
                          <Button variant="ghost" size="icon" onClick={() => openEdit(item)}>
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => deleteMutation.mutate(item.id)}>
                            <Trash2 className="h-4 w-4 text-[var(--color-destructive)]" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {data && data.total_pages > 1 && (
        <div className="flex justify-center gap-2">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</Button>
          <span className="flex items-center px-3 text-sm text-[var(--color-muted-foreground)]">
            Page {page} of {data.total_pages}
          </span>
          <Button variant="outline" size="sm" disabled={page >= data.total_pages} onClick={() => setPage(p => p + 1)}>Next</Button>
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingItem ? 'Edit Item' : 'Add Inventory Item'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Product Name</Label>
                <Input value={form.product_name} onChange={(e) => setForm({ ...form, product_name: e.target.value })} required />
              </div>
              <div className="space-y-2">
                <Label>SKU</Label>
                <Input value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} required />
              </div>
              <div className="space-y-2">
                <Label>Category</Label>
                <Input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} required />
              </div>
              <div className="space-y-2">
                <Label>Quantity</Label>
                <Input type="number" min={0} value={form.quantity} onChange={(e) => setForm({ ...form, quantity: parseInt(e.target.value) || 0 })} />
              </div>
              <div className="space-y-2">
                <Label>Unit Cost</Label>
                <Input type="number" min={0} step="0.01" value={form.unit_cost} onChange={(e) => setForm({ ...form, unit_cost: parseFloat(e.target.value) || 0 })} />
              </div>
              <div className="space-y-2">
                <Label>Reorder Point</Label>
                <Input type="number" min={0} value={form.reorder_point} onChange={(e) => setForm({ ...form, reorder_point: parseInt(e.target.value) || 0 })} />
              </div>
            </div>
            <Button type="submit" className="w-full" disabled={createMutation.isPending || updateMutation.isPending}>
              {editingItem ? 'Update Item' : 'Create Item'}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
