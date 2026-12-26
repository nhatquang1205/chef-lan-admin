import {
  BookOpen,
  ChartColumn,
  Clock,
  Croissant,
  Package,
  Receipt,
  Shapes,
  ShoppingBag,
  Store,
  Tags,
  UserCog,
  Users,
} from 'lucide-react'

export const NAV_GROUPS = [
  {
    title: 'Khoá học',
    items: [
      { to: '/courses', label: 'Khóa học', icon: BookOpen, permission: 'courses.manage' },
      { to: '/categories', label: 'Danh mục', icon: Tags, permission: 'courses.manage' },
      { to: '/customers', label: 'Khách hàng', icon: Users, permission: 'customers.manage' },
      { to: '/orders', label: 'Đơn hàng', icon: Receipt, permission: 'orders.manage' },
    ],
  },
  {
    title: 'Nhà hàng',
    items: [
      { to: '/stock/catalog', label: 'Sản phẩm', icon: Package, permission: 'stock.catalog.manage' },
      { to: '/stock/categories', label: 'Danh mục', icon: Shapes, permission: 'stock.catalog.manage' },
      { to: '/stock/batches', label: 'Mẻ bánh', icon: Croissant, permission: 'stock.production.write' },
      { to: '/stock/shift', label: 'Ca bán hàng', icon: Store, permission: 'stock.shift.operate' },
      { to: '/stock/reports', label: 'Báo cáo kho', icon: ChartColumn, permission: 'stock.reports.read' },
      { to: '/stock/kiotviet-sales', label: 'Dữ liệu KiotViet', icon: ShoppingBag, permission: 'stock.reports.read' },
    ],
  },
  {
    title: 'Quản lí chung',
    items: [
      { to: '/staff', label: 'Nhân viên', icon: UserCog, permission: 'staff.manage' },
      { to: '/stock/shifts', label: 'Ca làm', icon: Clock, permission: 'stock.catalog.manage' },
    ],
  },
]

// The order matters: `/` opens the first item the user may see.
export const NAV_ITEMS = NAV_GROUPS.flatMap((group) => group.items)
