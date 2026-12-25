import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { ChevronLeft, ChevronRight, Plus, Search } from 'lucide-react'
import { EmptyState, ErrorState, LoadingState } from '@/components/states'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { listStaff, listStaffGroups } from '@/lib/api/staff'
import type { StaffAdminResponse, StaffListParams } from '@/lib/api/types'
import { formatDateTime } from '@/lib/format'
import StaffDialog from './StaffDialog'

const PAGE_SIZE = 20
const ALL = 'all'
const STATUS_LABEL = { active: 'Đang hoạt động', locked: 'Đã khoá' }

function parseParams(search: URLSearchParams): StaffListParams {
  const page = Number(search.get('page'))
  const groupId = Number(search.get('group'))
  const status = search.get('status')
  return {
    q: search.get('q') ?? undefined,
    isActive: status === 'active' ? true : status === 'locked' ? false : undefined,
    groupId: Number.isInteger(groupId) && groupId > 0 ? groupId : undefined,
    page: Number.isInteger(page) && page > 1 ? page : 1,
  }
}

function StaffRow({ staff, onOpen }: { staff: StaffAdminResponse; onOpen: () => void }) {
  return (
    <TableRow className="cursor-pointer" onClick={onOpen}>
      <TableCell>
        <div className="min-w-32">
          <button type="button" className="text-left font-medium hover:underline">
            {staff.displayName}
          </button>
          {staff.jobTitle && <p className="text-xs text-muted-foreground">{staff.jobTitle}</p>}
        </div>
      </TableCell>
      <TableCell>{staff.email}</TableCell>
      <TableCell>
        <Badge variant={staff.role === 'Admin' ? 'default' : 'secondary'}>
          {staff.role === 'Admin' ? 'Admin' : 'Nhân viên'}
        </Badge>
      </TableCell>
      <TableCell>
        {staff.groups.length === 0 ? (
          '—'
        ) : (
          <div className="flex min-w-32 flex-wrap gap-1">
            {staff.groups.map((group) => (
              <Badge key={group.id} variant="outline">
                {group.name}
              </Badge>
            ))}
          </div>
        )}
      </TableCell>
      <TableCell>
        <div className="flex gap-1">
          <Badge variant={staff.isActive ? 'secondary' : 'destructive'}>
            {staff.isActive ? STATUS_LABEL.active : STATUS_LABEL.locked}
          </Badge>
          {staff.mustChangePassword && <Badge variant="outline">Chờ đổi mật khẩu</Badge>}
        </div>
      </TableCell>
      <TableCell className="whitespace-nowrap">
        {staff.lastLoginAt ? formatDateTime(staff.lastLoginAt) : 'Chưa đăng nhập'}
      </TableCell>
    </TableRow>
  )
}

export default function StaffTab() {
  const [searchParams, setSearchParams] = useSearchParams()
  const params = parseParams(searchParams)
  const urlQuery = params.q ?? ''
  const [searchText, setSearchText] = useState(urlQuery)
  const [editing, setEditing] = useState<StaffAdminResponse | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)

  const [syncedQuery, setSyncedQuery] = useState(urlQuery)
  if (syncedQuery !== urlQuery) {
    setSyncedQuery(urlQuery)
    setSearchText(urlQuery)
  }

  function update(changes: Record<string, string | undefined>, keepPage = false) {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current)
        for (const [key, value] of Object.entries(changes)) {
          if (value) next.set(key, value)
          else next.delete(key)
        }
        if (!keepPage) next.delete('page')
        return next
      },
      { replace: true },
    )
  }

  useEffect(() => {
    const trimmed = searchText.trim()
    if (trimmed === urlQuery) return
    const timer = setTimeout(() => {
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current)
          if (trimmed) next.set('q', trimmed)
          else next.delete('q')
          next.delete('page')
          return next
        },
        { replace: true },
      )
    }, 300)
    return () => clearTimeout(timer)
  }, [searchText, urlQuery, setSearchParams])

  const requestParams: StaffListParams = { ...params, pageSize: PAGE_SIZE }
  const staff = useQuery({
    queryKey: ['staff', requestParams],
    queryFn: () => listStaff(requestParams),
    placeholderData: keepPreviousData,
  })
  const groups = useQuery({ queryKey: ['staff-groups'], queryFn: listStaffGroups })

  const hasFilters = Boolean(params.q || params.isActive !== undefined || params.groupId)
  const data = staff.data

  const openDialog = (target: StaffAdminResponse | null) => {
    setEditing(target)
    setDialogOpen(true)
  }

  const addButton = (
    <Button onClick={() => openDialog(null)}>
      <Plus data-icon="inline-start" />
      Thêm nhân viên
    </Button>
  )

  function clearFilters() {
    setSearchText('')
    setSearchParams({}, { replace: true })
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap gap-2">
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-8"
            placeholder="Tên, email…"
            aria-label="Tìm nhân viên"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
          />
        </div>
        <Select
          value={params.isActive === undefined ? ALL : params.isActive ? 'active' : 'locked'}
          onValueChange={(v) => update({ status: v === ALL ? undefined : v })}
        >
          <SelectTrigger aria-label="Trạng thái" className="w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Tất cả trạng thái</SelectItem>
            {Object.entries(STATUS_LABEL).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={params.groupId ? String(params.groupId) : ALL}
          onValueChange={(v) => update({ group: v === ALL ? undefined : v })}
        >
          <SelectTrigger aria-label="Nhóm quyền" className="w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Tất cả nhóm</SelectItem>
            {groups.data?.map((group) => (
              <SelectItem key={group.id} value={String(group.id)}>
                {group.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="sm:ml-auto">{addButton}</div>
      </div>

      {staff.isPending ? (
        <LoadingState />
      ) : staff.isError && !data ? (
        <ErrorState error={staff.error} onRetry={() => void staff.refetch()} />
      ) : data && data.items.length === 0 ? (
        hasFilters ? (
          <EmptyState
            title="Không có nhân viên phù hợp"
            description="Thử đổi hoặc bỏ bớt bộ lọc."
            action={
              <Button variant="outline" onClick={clearFilters}>
                Xóa bộ lọc
              </Button>
            }
          />
        ) : (
          <EmptyState title="Chưa có nhân viên nào" action={addButton} />
        )
      ) : (
        data && (
          <div className="flex flex-col gap-4">
            <Card className={`overflow-hidden p-0 transition-opacity ${staff.isPlaceholderData ? 'opacity-60' : ''}`}>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Họ tên</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Vai trò</TableHead>
                    <TableHead>Nhóm quyền</TableHead>
                    <TableHead>Trạng thái</TableHead>
                    <TableHead>Đăng nhập gần nhất</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.items.map((item) => (
                    <StaffRow key={item.id} staff={item} onOpen={() => openDialog(item)} />
                  ))}
                </TableBody>
              </Table>
            </Card>

            <div className="flex items-center justify-between gap-2">
              <p className="text-sm text-muted-foreground">
                Trang {data.page} / {Math.max(data.totalPages, 1)} · {data.totalCount} nhân viên
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!data.hasPrevious}
                  onClick={() => update({ page: String(data.page - 1) }, true)}
                >
                  <ChevronLeft data-icon="inline-start" />
                  Trước
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!data.hasNext}
                  onClick={() => update({ page: String(data.page + 1) }, true)}
                >
                  Sau
                  <ChevronRight data-icon="inline-end" />
                </Button>
              </div>
            </div>
          </div>
        )
      )}

      <StaffDialog open={dialogOpen} onOpenChange={setDialogOpen} staff={editing} />
    </>
  )
}
