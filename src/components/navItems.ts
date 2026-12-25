import { BookOpen, Receipt, Tags, UserCog, Users } from 'lucide-react'

// The order matters: `/` opens the first item the user may see.
export const NAV_ITEMS = [
  { to: '/courses', label: 'Khóa học', icon: BookOpen, permission: 'courses.manage' },
  { to: '/categories', label: 'Danh mục', icon: Tags, permission: 'courses.manage' },
  { to: '/customers', label: 'Khách hàng', icon: Users, permission: 'customers.manage' },
  { to: '/orders', label: 'Đơn hàng', icon: Receipt, permission: 'orders.manage' },
  { to: '/staff', label: 'Nhân viên', icon: UserCog, permission: 'staff.manage' },
]
