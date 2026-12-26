import { BookOpen, ChartColumn, Croissant, Package, Receipt, ShoppingBag, Store, Tags, UserCog, Users } from 'lucide-react'

// The order matters: `/` opens the first item the user may see.
export const NAV_ITEMS = [
  { to: '/courses', label: 'Khóa học', icon: BookOpen, permission: 'courses.manage' },
  { to: '/categories', label: 'Danh mục', icon: Tags, permission: 'courses.manage' },
  { to: '/customers', label: 'Khách hàng', icon: Users, permission: 'customers.manage' },
  { to: '/orders', label: 'Đơn hàng', icon: Receipt, permission: 'orders.manage' },
  { to: '/stock/batches', label: 'Mẻ bánh', icon: Croissant, permission: 'stock.production.write' },
  { to: '/stock/shift', label: 'Ca bán hàng', icon: Store, permission: 'stock.shift.operate' },
  { to: '/stock/reports', label: 'Báo cáo kho', icon: ChartColumn, permission: 'stock.reports.read' },
  { to: '/stock/kiotviet-sales', label: 'Bán hàng KiotViet', icon: ShoppingBag, permission: 'stock.reports.read' },
  { to: '/stock/catalog', label: 'Sản phẩm kho', icon: Package, permission: 'stock.catalog.manage' },
  { to: '/staff', label: 'Nhân viên', icon: UserCog, permission: 'staff.manage' },
]
