export interface User {
  id: string
  supabase_id: string
  email: string
  full_name: string | null
  avatar_url: string | null
  created_at: string
  updated_at: string
}

export interface InventoryItem {
  id: string
  user_id: string
  product_name: string
  sku: string
  category: string
  quantity: number
  unit_cost: string
  reorder_point: number
  created_at: string
  updated_at: string
}

export interface InventoryListResponse {
  items: InventoryItem[]
  total: number
  page: number
  page_size: number
  total_pages: number
}

export interface Supplier {
  id: string
  user_id: string
  name: string
  email: string
  country: string
  lead_time_days: number
  reliability_score: string
  notes: string | null
  created_at: string
  updated_at: string
}

export interface SupplierListResponse {
  items: Supplier[]
  total: number
  page: number
  page_size: number
  total_pages: number
}

export interface Forecast {
  id: string
  user_id: string
  inventory_id: string | null
  product_name: string
  predicted_demand: number
  confidence_score: string
  reorder_recommendation: number
  forecast_data: { points: { date: string; demand: number }[] } | null
  created_at: string
}

export interface Recommendation {
  id: string
  user_id: string
  inventory_id: string | null
  supplier_id: string | null
  product_name: string
  purchase_quantity: number
  estimated_cost: string
  preferred_supplier: string | null
  risk_score: string | null
  risk_category: string | null
  reasoning: string | null
  status: string
  created_at: string
}

export interface AgentRun {
  id: string
  user_id: string
  workflow_type: string
  status: string
  agent_logs: AgentLog[] | null
  results: AgentResults | null
  error_message: string | null
  started_at: string | null
  completed_at: string | null
  created_at: string
}

export interface AgentLog {
  agent: string
  status: string
  message: string
  timestamp: string
}

export interface AgentResults {
  forecasts: Array<{
    product_name: string
    predicted_demand: number
    confidence_score: number
    reorder_recommendation: number
  }>
  risk_analyses: Array<{
    supplier_name: string
    risk_score: number
    risk_category: string
    recommendation: string
  }>
  recommendations: Array<{
    product_name: string
    purchase_quantity: number
    estimated_cost: number
    preferred_supplier: string
    risk_category: string
  }>
  final_summary: string
}

export interface Report {
  id: string
  user_id: string
  report_type: string
  title: string
  content: Record<string, unknown> | null
  file_path: string | null
  created_at: string
}

export interface DashboardStats {
  total_inventory_items: number
  total_suppliers: number
  low_stock_items: number
  total_inventory_value: string
  active_recommendations: number
  risk_alerts: number
  avg_supplier_reliability: string
  recent_forecasts: Forecast[]
  recent_recommendations: Recommendation[]
}

export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

export interface RiskAnalysis {
  supplier_id: string
  supplier_name: string
  risk_score: number
  risk_category: string
  reliability_score: number
  lead_time_days: number
  recommendation: string
}
