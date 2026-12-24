import { Outlet } from 'react-router'
import ForbiddenPage from '@/features/auth/ForbiddenPage'
import { useAuth } from '@/lib/auth/context'

export default function RequirePermission({ code }: { code: string }) {
  const { can } = useAuth()
  return can(code) ? <Outlet /> : <ForbiddenPage />
}
