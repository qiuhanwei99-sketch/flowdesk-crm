import { useQuery } from '@tanstack/react-query'
import type { Session } from '@supabase/supabase-js'
import { fetchWorkspaceData, seedDemoData } from './api'

export function useCrmWorkspace(session: Session) {
  return useQuery({
    queryKey: ['crm-workspace', session.user.id],
    queryFn: async () => {
      if (session.user.is_anonymous) await seedDemoData()
      return fetchWorkspaceData()
    },
  })
}
