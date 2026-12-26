import { Route, Routes } from 'react-router'
import AppLayout from '@/components/AppLayout'
import RequireAuth from '@/components/RequireAuth'
import RequirePermission from '@/components/RequirePermission'
import ChangePasswordPage from '@/features/auth/ChangePasswordPage'
import HomePage from '@/features/auth/HomePage'
import LoginPage from '@/features/auth/LoginPage'
import CategoriesPage from '@/features/categories/CategoriesPage'
import CoursesPage from '@/features/courses/CoursesPage'
import CourseCreatePage from '@/features/courses/CourseCreatePage'
import CoursePage from '@/features/courses/CoursePage'
import CustomerCreatePage from '@/features/customers/CustomerCreatePage'
import CustomerImportPage from '@/features/customers/CustomerImportPage'
import CustomerPage from '@/features/customers/CustomerPage'
import CustomersPage from '@/features/customers/CustomersPage'
import CreateOrderPage from '@/features/orders/CreateOrderPage'
import OrdersPage from '@/features/orders/OrdersPage'
import LessonCreatePage from '@/features/lessons/LessonCreatePage'
import LessonPage from '@/features/lessons/LessonPage'
import StaffPage from '@/features/staff/StaffPage'
import BatchesPage from '@/features/stock/batches/BatchesPage'
import CatalogPage from '@/features/stock/catalog/CatalogPage'
import ProductImportPage from '@/features/stock/catalog/ProductImportPage'
import ShiftsPage from '@/features/stock/catalog/ShiftsPage'
import StockCategoriesPage from '@/features/stock/catalog/StockCategoriesPage'
import KiotVietSalesPage from '@/features/stock/kiotviet/KiotVietSalesPage'
import ReportsPage from '@/features/stock/reports/ReportsPage'
import SessionDetailPage from '@/features/stock/reports/SessionDetailPage'
import ShiftPage from '@/features/stock/shift/ShiftPage'

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<RequireAuth />}>
        <Route element={<AppLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route element={<RequirePermission code="courses.manage" />}>
            <Route path="/courses" element={<CoursesPage />} />
            <Route path="/courses/new" element={<CourseCreatePage />} />
            <Route path="/courses/:id" element={<CoursePage />} />
            <Route path="/courses/:courseId/lessons/new" element={<LessonCreatePage />} />
            <Route path="/courses/:courseId/lessons/:lessonId" element={<LessonPage />} />
            <Route path="/categories" element={<CategoriesPage />} />
          </Route>
          <Route element={<RequirePermission code="customers.manage" />}>
            <Route path="/customers" element={<CustomersPage />} />
            <Route path="/customers/new" element={<CustomerCreatePage />} />
            <Route path="/customers/import" element={<CustomerImportPage />} />
            <Route path="/customers/:id" element={<CustomerPage />} />
          </Route>
          <Route element={<RequirePermission code="orders.manage" />}>
            <Route path="/orders" element={<OrdersPage />} />
            <Route path="/orders/new" element={<CreateOrderPage />} />
          </Route>
          <Route element={<RequirePermission code="stock.production.write" />}>
            <Route path="/stock/batches" element={<BatchesPage />} />
          </Route>
          <Route element={<RequirePermission code="stock.shift.operate" />}>
            <Route path="/stock/shift" element={<ShiftPage />} />
          </Route>
          <Route element={<RequirePermission code="stock.reports.read" />}>
            <Route path="/stock/reports" element={<ReportsPage />} />
            <Route path="/stock/reports/sessions/:id" element={<SessionDetailPage />} />
            <Route path="/stock/kiotviet-sales" element={<KiotVietSalesPage />} />
          </Route>
          <Route element={<RequirePermission code="stock.catalog.manage" />}>
            <Route path="/stock/catalog" element={<CatalogPage />} />
            <Route path="/stock/catalog/import" element={<ProductImportPage />} />
            <Route path="/stock/categories" element={<StockCategoriesPage />} />
            <Route path="/stock/shifts" element={<ShiftsPage />} />
          </Route>
          <Route element={<RequirePermission code="staff.manage" />}>
            <Route path="/staff" element={<StaffPage />} />
          </Route>
          <Route path="/change-password" element={<ChangePasswordPage />} />
        </Route>
      </Route>
      <Route path="*" element={<main className="p-6 text-2xl font-semibold">Không tìm thấy trang</main>} />
    </Routes>
  )
}
