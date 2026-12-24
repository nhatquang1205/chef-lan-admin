import { Navigate } from 'react-router'
import { NAV_ITEMS } from '@/components/navItems'
import { useAuth } from '@/lib/auth/context'
import NoAccessPage from './NoAccessPage'

export default function HomePage() {
  const { can } = useAuth()
  const first = NAV_ITEMS.find((item) => can(item.permission))
  return first ? <Navigate to={first.to} replace /> : <NoAccessPage />
}
