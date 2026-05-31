import { useAuth } from '@/contexts/AuthContext'

/** Gate React Query requests until Supabase session is ready */
export function useApiEnabled() {
  const { session, loading } = useAuth()
  return !loading && Boolean(session?.access_token)
}
