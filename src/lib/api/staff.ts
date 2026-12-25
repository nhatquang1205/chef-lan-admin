import { adminFetch } from './admin'
import { queryClient } from '@/lib/query'
import type {
  CreateStaffRequest,
  PagedResult,
  PermissionResponse,
  StaffAdminResponse,
  StaffGroupRequest,
  StaffGroupResponse,
  StaffListParams,
  UpdateStaffRequest,
} from './types'

const BASE = '/api/v1/admins/staff'
const GROUPS = '/api/v1/admins/staff-groups'

const invalidateStaff = () => queryClient.invalidateQueries({ queryKey: ['staff'] })

// Staff rows carry their group names, so a group change makes both stale.
const invalidateGroups = () =>
  Promise.all([queryClient.invalidateQueries({ queryKey: ['staff-groups'] }), invalidateStaff()])

export function listPermissions() {
  return adminFetch<PermissionResponse[]>('/api/v1/admins/permissions')
}

export function listStaffGroups() {
  return adminFetch<StaffGroupResponse[]>(GROUPS)
}

export async function createStaffGroup(input: StaffGroupRequest) {
  const created = await adminFetch<StaffGroupResponse>(GROUPS, { method: 'POST', body: input })
  await invalidateGroups()
  return created
}

export async function updateStaffGroup(id: number, input: StaffGroupRequest) {
  const updated = await adminFetch<StaffGroupResponse>(`${GROUPS}/${id}`, { method: 'PUT', body: input })
  await invalidateGroups()
  return updated
}

export async function deleteStaffGroup(id: number) {
  await adminFetch(`${GROUPS}/${id}`, { method: 'DELETE' })
  await invalidateGroups()
}

export function listStaff(params: StaffListParams) {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') search.set(key, String(value))
  }
  const query = search.toString()
  return adminFetch<PagedResult<StaffAdminResponse>>(query ? `${BASE}?${query}` : BASE)
}

export async function createStaff(input: CreateStaffRequest) {
  const created = await adminFetch<StaffAdminResponse>(BASE, { method: 'POST', body: input })
  await invalidateStaff()
  return created
}

export async function updateStaff(id: number, input: UpdateStaffRequest) {
  const updated = await adminFetch<StaffAdminResponse>(`${BASE}/${id}`, { method: 'PUT', body: input })
  await invalidateStaff()
  return updated
}

export async function resetStaffPassword(id: number) {
  await adminFetch(`${BASE}/${id}/reset-password`, { method: 'POST', body: {} })
  await invalidateStaff()
}
