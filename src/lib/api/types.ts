export type CourseStatus = 'Draft' | 'Published' | 'Archived'
export type CourseLevel = 'Unspecified' | 'Beginner' | 'Intermediate' | 'Advanced'
export type CourseSortOrder = 'Newest' | 'PriceAsc' | 'PriceDesc' | 'Title'
export type VideoProvider = 'None' | 'YouTube' | 'Vimeo' | 'Cdn' | 'Facebook' | 'Bunny'
export type CategoryStatus = 'Active' | 'InActive'

export interface ProblemDetails {
  title?: string
  status?: number
  detail?: string | null
  code?: string | null
  errors?: Record<string, string[]> | null
}

export interface PagedResult<T> {
  items: T[]
  page: number
  pageSize: number
  totalCount: number
  totalPages: number
  hasPrevious: boolean
  hasNext: boolean
}

export interface StaffResponse {
  id: number
  email: string
  displayName: string
  role: string
  jobTitle?: string | null
  mustChangePassword: boolean
  permissions: string[]
}

export interface BffLoginResponse {
  user: StaffResponse
}

export interface LoginRequest {
  email: string
  password: string
}

export interface ChangePasswordRequest {
  currentPassword: string
  newPassword: string
}

export interface CategoryResponse {
  id: number
  name: string
  slug: string
  description?: string | null
  thumbnailUrl?: string | null
}

export interface CategoryAdminResponse extends CategoryResponse {
  displayOrder: number
  status: CategoryStatus
}

export interface CategoryRequest {
  name: string
  description?: string | null
  thumbnailUrl?: string | null
  displayOrder?: number | null
  status: CategoryStatus
}

export interface CourseListItemResponse {
  id: number
  slug: string
  title: string
  subtitle?: string | null
  thumbnailUrl?: string | null
  level: CourseLevel
  status: CourseStatus
  publishedAt?: string | null
  priceVnd: number
  compareAtPriceVnd?: number | null
  priceDisplay: string
  lessonCount: number
  totalDurationSeconds: number
  accessDurationDays?: number | null
  isSharedModule: boolean
  categories: CategoryResponse[]
}

export interface CourseAdminDetailResponse {
  id: number
  slug: string
  title: string
  subtitle?: string | null
  description?: string | null
  whatYouWillLearn?: string | null
  metaDescription?: string | null
  thumbnailUrl?: string | null
  promoVideoUrl?: string | null
  level: CourseLevel
  status: CourseStatus
  publishedAt?: string | null
  priceVnd: number
  compareAtPriceVnd?: number | null
  currency: string
  accessDurationDays?: number | null
  lessonCount: number
  totalDurationSeconds: number
  enrollmentCount: number
  legacyFacebookGroupUrl?: string | null
  isSharedModule: boolean
  includesCount?: number
  includedInCount?: number
  imageCount?: number
  categories: CategoryResponse[]
}

export interface CourseImageResponse {
  id: number
  url: string
  alt?: string | null
  width?: number | null
  height?: number | null
  sortOrder: number
}

export interface CourseIncludeResponse {
  includedCourseId: number
  slug: string
  title: string
  status: CourseStatus
  priceVnd: number
  lessonCount: number
  discountVnd: number
  sortOrder: number
}

export interface IncludedInResponse {
  id: number
  slug: string
  title: string
}

export interface CourseRequest {
  title: string
  subtitle?: string | null
  description?: string | null
  whatYouWillLearn?: string | null
  metaDescription?: string | null
  thumbnailUrl?: string | null
  promoVideoUrl?: string | null
  priceVnd: number
  compareAtPriceVnd?: number | null
  accessDurationDays?: number | null
  legacyFacebookGroupUrl?: string | null
  categoryIds?: number[] | null
  level: CourseLevel
  isSharedModule: boolean
}

export interface CourseListParams {
  status?: CourseStatus
  q?: string
  categorySlug?: string
  level?: CourseLevel
  isSharedModule?: boolean
  sort?: CourseSortOrder
  page?: number
  pageSize?: number
}

export interface LessonListItemResponse {
  id: number
  courseId: number
  slug: string
  title: string
  sortOrder: number
  isPublished: boolean
  priceVnd?: number | null
  includedInCourse: boolean
  videoCount: number
  durationSeconds: number
}

export interface LessonDetailResponse extends LessonListItemResponse {
  description?: string | null
  recipes?: string | null
  resourcesUrl?: string | null
}

export interface LessonRequest {
  title: string
  description?: string | null
  recipes?: string | null
  resourcesUrl?: string | null
  isPublished: boolean
  priceVnd?: number | null
  includedInCourse: boolean
}

export interface LessonOrderRequest {
  lessonIds: number[]
}

export interface LessonVideoResponse {
  id: number
  lessonId: number
  publicId: string
  sortOrder: number
  title: string
  description?: string | null
  provider: VideoProvider
  externalId?: string | null
  url?: string | null
  thumbnailUrl?: string | null
  durationSeconds: number
  isFree: boolean
  freeTillSeconds?: number | null
  isPublished: boolean
}

export interface LessonVideoRequest {
  title: string
  description?: string | null
  externalId?: string | null
  url?: string | null
  thumbnailUrl?: string | null
  durationSeconds: number
  isFree: boolean
  freeTillSeconds?: number | null
  provider: VideoProvider
  isPublished: boolean
}

export interface VideoOrderRequest {
  videoIds: number[]
}

export interface ImageUploadResponse {
  url: string
}

export interface VideoUploadResponse {
  videoId: string
  title: string
}

export type CustomerStatus = 'Active' | 'Invited' | 'InviteExpired' | 'NotInvited' | 'Inactive'

export interface CustomerListParams {
  q?: string
  status?: CustomerStatus
  page?: number
  pageSize?: number
}

export interface CustomerListItemResponse {
  id: number
  fullName: string
  email?: string | null
  phone?: string | null
  provinceCode?: string | null
  status: CustomerStatus
  invitedAt?: string | null
  activatedAt?: string | null
  lastLoginAt?: string | null
  createdAt: string
  courseCount: number
  lessonCount: number
}

export interface CustomerDetailResponse {
  id: number
  fullName: string
  email?: string | null
  phone?: string | null
  provinceCode?: string | null
  facebookProfileUrl?: string | null
  note?: string | null
  isActive: boolean
  status: CustomerStatus
  invitedAt?: string | null
  inviteExpiresAt?: string | null
  inviteError?: string | null
  activatedAt?: string | null
  lastLoginAt?: string | null
  createdAt: string
}

export interface CustomerRequest {
  fullName: string
  email: string
  phone: string | null
  provinceCode: string | null
  facebookProfileUrl: string | null
  note: string | null
  sendInvite?: boolean
}

export interface ProvinceResponse {
  code: string
  name: string
}

export interface InviteResponse {
  invitedAt: string
  inviteExpiresAt: string
}

export type EnrollmentStatus = 'Pending' | 'Active' | 'Expired' | 'Revoked'

interface EnrollmentBase {
  id: number
  customerId: number
  status: EnrollmentStatus
  source: string
  accessGrantedAt?: string | null
  expiresAt?: string | null
  isPaid: boolean
  amountPaidVnd?: number | null
  paymentNote?: string | null
  paymentReference?: string | null
}

export interface CourseEnrollmentResponse extends EnrollmentBase {
  courseId: number
  courseTitle?: string | null
  listPriceVnd?: number | null
  discountVnd?: number | null
  discountReason?: string | null
}

export interface QuoteDiscount {
  includedCourseId: number
  title: string
  discountVnd: number
  reason: string
}

export interface CourseQuoteResponse {
  listPriceVnd: number
  discounts: QuoteDiscount[]
  finalPriceVnd: number
}

export interface LessonEnrollmentResponse extends EnrollmentBase {
  lessonId: number
  courseId?: number | null
  lessonTitle?: string | null
}

export interface CustomerAccessResponse {
  customerId: number
  courses: CourseEnrollmentResponse[]
  lessons: LessonEnrollmentResponse[]
}

export interface GrantAccessFields {
  customerId: number
  isPaid: boolean
  amountPaidVnd?: number | null
  paymentNote?: string | null
  paymentReference?: string | null
  listPriceVnd?: number | null
  discountVnd?: number | null
  discountReason?: string | null
}

export type OrderStatus = 'Pending' | 'Paid' | 'Expired' | 'Cancelled'
export type OrderPaymentMethod = 'BankTransfer' | 'ContactChef' | 'StaffCreated'
export type OrderPaidVia = 'Webhook' | 'Manual' | 'Free'

export interface AdminOrderItemResponse {
  kind: 'Course' | 'Lesson'
  title: string
  courseSlug: string
  listPriceVnd: number
  discountVnd: number
  unitPriceVnd: number
  discountReason?: string | null
}

export interface AdminOrderResponse {
  id: number
  code: string
  status: OrderStatus
  paymentMethod: OrderPaymentMethod
  amountVnd: number
  discountVnd?: number | null
  discountReason?: string | null
  customerId: number
  customerName?: string | null
  customerEmail?: string | null
  customerPhone?: string | null
  createdAt: string
  expiresAt: string
  paidAt?: string | null
  paidVia?: OrderPaidVia | null
  paidReason?: string | null
  paidByStaffId?: number | null
  paymentTransactionId?: number | null
  items: AdminOrderItemResponse[]
}

export interface OrderListParams {
  q?: string
  status?: OrderStatus
  paymentMethod?: OrderPaymentMethod
  customerId?: number
  page?: number
  pageSize?: number
}

export interface StaffQuoteDiscount {
  includedCourseId: number
  title: string
  discountVnd: number
  reason: string
}

export interface StaffQuoteItem {
  courseId: number
  title: string
  slug: string
  status: CourseStatus
  listPriceVnd: number
  discounts: StaffQuoteDiscount[]
  systemPriceVnd: number
  alreadyOwned: boolean
}

export interface StaffOrderQuoteResponse {
  items: StaffQuoteItem[]
  subtotalVnd: number
}

export interface CreateStaffOrderRequest {
  customerId: number
  items: { courseId: number; unitPriceVnd?: number }[]
  orderDiscountVnd?: number
  orderDiscountReason?: string
  note: string
}

export type StaffRole = 'Admin' | 'Staff'

export interface PermissionResponse {
  code: string
  name: string
  group: string
  sort: number
}

export interface StaffGroupRequest {
  name: string
  description: string | null
  permissionCodes: string[]
}

export interface StaffGroupResponse {
  id: number
  name: string
  description?: string | null
  permissionCodes: string[]
}

export interface StaffGroupSummary {
  id: number
  name: string
}

export interface StaffAdminResponse {
  id: number
  email: string
  displayName: string
  jobTitle?: string | null
  role: StaffRole
  isActive: boolean
  mustChangePassword: boolean
  lastLoginAt?: string | null
  groups: StaffGroupSummary[]
}

export interface StaffListParams {
  q?: string
  isActive?: boolean
  groupId?: number
  page?: number
  pageSize?: number
}

export interface CreateStaffRequest {
  email: string
  displayName: string
  jobTitle: string | null
  role: StaffRole
  groupIds: number[]
}

export interface UpdateStaffRequest {
  displayName: string
  jobTitle: string | null
  role: StaffRole
  groupIds: number[]
  isActive: boolean
}

export interface ProductCategoryResponse {
  id: number
  name: string
  sortOrder: number
  productCount: number
}

export interface ProductCategoryRequest {
  name: string
  sortOrder: number
}

export interface ProductResponse {
  id: number
  code: string
  name: string
  unit: string
  category?: { id: number; name: string } | null
  salePriceVnd: number
  shelfLifeDays?: number | null
  trackStock: boolean
  imageUrl?: string | null
  kiotVietCode?: string | null
}

export type ProductImportAction = 'Create' | 'Update' | 'Unchanged' | 'Error'

export type ProductImportChange = 'name' | 'category' | 'salePrice'

export interface ProductImportGroup {
  name: string
  rowCount: number
  // Null when the category will be created.
  categoryId: number | null
  trackStock: boolean
}

export interface ProductImportRow {
  rowNumber: number
  kiotVietCode: string | null
  name: string | null
  group: string | null
  salePriceVnd: number | null
  // Current tracking of the matched product; null for a new or error row.
  trackStock: boolean | null
  action: ProductImportAction
  productId: number | null
  code: string | null
  changes: ProductImportChange[]
  error: string | null
}

export interface ProductImportPreview {
  counts: { create: number; update: number; unchanged: number; error: number }
  groups: ProductImportGroup[]
  rows: ProductImportRow[]
  notInFile: { productId: number; code: string; name: string; kiotVietCode: string }[]
}

export interface ProductImportResult {
  created: number
  updated: number
  unchanged: number
  errors: number
  categoriesCreated: number
}

export interface ProductRequest {
  code: string | null
  name: string
  unit: string
  categoryId: number | null
  salePriceVnd: number
  shelfLifeDays: number | null
  trackStock: boolean
  imageUrl: string | null
}

export interface ProductListParams {
  q?: string
  categoryId?: number
  trackStock?: boolean
}

export interface ShiftResponse {
  id: number
  name: string
  startTime: string
  endTime: string
}

export interface ShiftRequest {
  name: string
  startTime: string
  endTime: string
}

export type BatchStatus = 'Pending' | 'Approved'
export type SessionStatus = 'Open' | 'Closed' | 'Locked'
export type WasteReason = 'Expired' | 'Damaged' | 'Other'
export type DifferenceType = 'Count' | 'Batch' | 'Handover'

export interface BatchResponse {
  id: number
  productId: number
  productCode: string
  productName: string
  unit: string
  quantity: number
  note?: string | null
  status: BatchStatus
  sessionId?: number | null
  approvedQuantity?: number | null
  approvedAt?: string | null
  approvedByName?: string | null
  enteredByUserId: number
  enteredByName: string
  enteredAt: string
}

export interface BatchRequest {
  productId: number
  quantity: number
  note: string | null
}

export interface BatchListParams {
  status?: BatchStatus
  mine?: boolean
  page?: number
  pageSize?: number
}

export interface SessionLineResponse {
  productId: number
  productCode: string
  productName: string
  unit: string
  opening: number
  produced: number
  sold: number
  waste: number
  expected: number
  counted?: number | null
  handoverCounted?: number | null
  finalCounted?: number | null
  variance?: number | null
}

export interface WasteEntryResponse {
  id: number
  productId: number
  productCode: string
  productName: string
  unit: string
  quantity: number
  reason: WasteReason
  note?: string | null
}

export interface SessionResponse {
  id: number
  businessDate: string
  shiftId: number
  shiftName: string
  shiftStartTime: string
  shiftEndTime: string
  status: SessionStatus
  previousSessionId?: number | null
  openedAt: string
  openedByName: string
  closedAt?: string | null
  closedByName?: string | null
  lockedAt?: string | null
  lockedByName?: string | null
  lines: SessionLineResponse[]
  batches: BatchResponse[]
  waste: WasteEntryResponse[]
}

export interface SessionSummaryResponse {
  id: number
  businessDate: string
  shiftName: string
  status: SessionStatus
  openedByName: string
  closedByName?: string | null
  lockedByName?: string | null
  varianceLineCount: number
}

export interface TakeOverRequest {
  shiftId: number
  counts: { productId: number; quantity: number }[]
}

export interface CloseSessionRequest {
  lines: { productId: number; sold: number; counted: number | null }[]
  waste: { productId: number; quantity: number; reason: WasteReason; note: string | null }[]
}

export interface SummaryReportResponse {
  from: string
  to: string
  sessionCount: number
  items: {
    productId: number
    productCode: string
    productName: string
    unit: string
    produced: number
    sold: number
    waste: number
    variance: number
  }[]
}

export interface DifferenceResponse {
  type: DifferenceType
  businessDate: string
  sessionId: number
  shiftName: string
  productId: number
  productCode: string
  productName: string
  unit: string
  entered: number
  actual: number
  difference: number
  enteredByName: string
  approvedByName?: string | null
  note?: string | null
}

export interface CurrentStockResponse {
  basis: 'Open' | 'Closed' | 'None'
  sessionId?: number | null
  businessDate?: string | null
  shiftName?: string | null
  items: { productId: number; productCode: string; productName: string; unit: string; quantity: number }[]
}

export interface KiotVietSync {
  enabled: boolean
  lastSuccessAt: string | null
  lastFailureAt: string | null
  failing: boolean
}

export interface KiotVietSalesParams {
  from: string
  to: string
  // HH:mm, shop time: the start on `from` and the end (excluded) on `to`.
  fromTime?: string
  toTime?: string
  categoryId?: number
  // Only codes that are not in our catalog; never together with categoryId.
  uncategorized?: boolean
  q?: string
}

export interface KiotVietSalesItem {
  kiotVietCode: string
  name: string
  quantity: number
  productId: number | null
  categoryName: string | null
}

export interface KiotVietSalesResponse {
  items: KiotVietSalesItem[]
  totalQuantity: number
  sync: KiotVietSync
}

export interface KiotVietSessionSalesResponse {
  items: { kiotVietCode: string; name: string; quantity: number; productId: number | null }[]
  sync: KiotVietSync
}
