import { adminFetch } from './admin'
import { queryClient } from '@/lib/query'
import type {
  BatchListParams,
  BatchRequest,
  BatchResponse,
  CloseSessionRequest,
  CurrentStockResponse,
  DifferenceResponse,
  DifferenceType,
  KiotVietSalesParams,
  KiotVietSalesResponse,
  KiotVietSessionSalesResponse,
  KiotVietSync,
  PagedResult,
  ProductCategoryRequest,
  ProductCategoryResponse,
  ProductImportPreview,
  ProductImportResult,
  ProductListParams,
  ProductRequest,
  ProductResponse,
  SessionResponse,
  SessionSummaryResponse,
  ShiftRequest,
  ShiftResponse,
  SummaryReportResponse,
  TakeOverRequest,
} from './types'

const BASE = '/api/v1/stock'

// Stock data is interlinked (batches, lines, reports, catalog counts), so a write makes all of it stale.
export const invalidateStock = () => queryClient.invalidateQueries({ queryKey: ['stock'] })

async function write<T = void>(path: string, method: 'POST' | 'PUT' | 'DELETE', body?: unknown) {
  const result = await adminFetch<T>(`${BASE}${path}`, { method, body })
  await invalidateStock()
  return result
}

function read<T>(path: string, params: object = {}) {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') search.set(key, String(value))
  }
  const query = search.toString()
  return adminFetch<T>(query ? `${BASE}${path}?${query}` : `${BASE}${path}`)
}

export const listProducts = (params: ProductListParams = {}) => read<ProductResponse[]>('/products', params)
export const listProductUnits = () => read<string[]>('/products/units')
export const createProduct = (input: ProductRequest) => write<ProductResponse>('/products', 'POST', input)
export const updateProduct = (id: number, input: ProductRequest) =>
  write<ProductResponse>(`/products/${id}`, 'PUT', input)
export const deleteProduct = (id: number) => write(`/products/${id}`, 'DELETE')

export function previewProductImport(file: File) {
  const formData = new FormData()
  formData.append('file', file)
  return adminFetch<ProductImportPreview>(`${BASE}/products/import/preview`, { method: 'POST', formData })
}

export async function applyProductImport(file: File, trackedGroups: string[]) {
  const formData = new FormData()
  formData.append('file', file)
  for (const group of trackedGroups) formData.append('trackedGroups', group)
  const result = await adminFetch<ProductImportResult>(`${BASE}/products/import`, { method: 'POST', formData })
  await invalidateStock()
  return result
}

export const listProductCategories = () => read<ProductCategoryResponse[]>('/product-categories')
export const createProductCategory = (input: ProductCategoryRequest) => write('/product-categories', 'POST', input)
export const updateProductCategory = (id: number, input: ProductCategoryRequest) =>
  write(`/product-categories/${id}`, 'PUT', input)
export const deleteProductCategory = (id: number) => write(`/product-categories/${id}`, 'DELETE')

export const listShifts = () => read<ShiftResponse[]>('/shifts')
export const createShift = (input: ShiftRequest) => write('/shifts', 'POST', input)
export const updateShift = (id: number, input: ShiftRequest) => write(`/shifts/${id}`, 'PUT', input)
export const deleteShift = (id: number) => write(`/shifts/${id}`, 'DELETE')

export const listBatches = (params: BatchListParams) => read<PagedResult<BatchResponse>>('/batches', params)
export const createBatch = (input: BatchRequest) => write<BatchResponse>('/batches', 'POST', input)
export const updateBatch = (id: number, input: BatchRequest) => write<BatchResponse>(`/batches/${id}`, 'PUT', input)
export const deleteBatch = (id: number) => write(`/batches/${id}`, 'DELETE')
// No quantity agrees with the baker's.
export const approveBatch = (id: number, quantity?: number) =>
  write<BatchResponse>(`/batches/${id}/approve`, 'POST', { quantity })

export const getCurrentSession = () => read<{ session: SessionResponse | null }>('/sessions/current')
export const takeOver = (input: TakeOverRequest) => write<SessionResponse>('/sessions', 'POST', input)
export const closeSession = (id: number, input: CloseSessionRequest) =>
  write<SessionResponse>(`/sessions/${id}/close`, 'PUT', input)
export const listSessions = (params: { from: string; to: string; page?: number; pageSize?: number }) =>
  read<PagedResult<SessionSummaryResponse>>('/sessions', params)
export const getSession = (id: number) => read<SessionResponse>(`/sessions/${id}`)

export const getSummaryReport = (params: { from: string; to: string }) =>
  read<SummaryReportResponse>('/reports/summary', params)
export const getDifferencesReport = (params: { from: string; to: string; type?: DifferenceType }) =>
  read<DifferenceResponse[]>('/reports/differences', params)
export const getCurrentStock = () => read<CurrentStockResponse>('/reports/current-stock')

export const getKiotVietSales = (params: KiotVietSalesParams) =>
  read<KiotVietSalesResponse>('/kiotviet/sales', params)
export const getKiotVietSessionSales = (sessionId: number) =>
  read<KiotVietSessionSalesResponse>(`/kiotviet/sessions/${sessionId}/sales`)
export const getKiotVietStatus = () => read<{ sync: KiotVietSync }>('/kiotviet/status')
