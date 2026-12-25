import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { EmptyState, ErrorState, LoadingState } from '@/components/states'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { listStaffGroups } from '@/lib/api/staff'
import type { StaffGroupResponse } from '@/lib/api/types'
import GroupDialog from './GroupDialog'

export default function GroupsTab() {
  const groups = useQuery({ queryKey: ['staff-groups'], queryFn: listStaffGroups })
  const [editing, setEditing] = useState<StaffGroupResponse | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)

  const openDialog = (target: StaffGroupResponse | null) => {
    setEditing(target)
    setDialogOpen(true)
  }

  const addButton = (
    <Button onClick={() => openDialog(null)}>
      <Plus data-icon="inline-start" />
      Thêm nhóm quyền
    </Button>
  )

  return (
    <>
      <div className="mb-4 flex justify-end">{addButton}</div>

      {groups.isPending ? (
        <LoadingState />
      ) : groups.isError && !groups.data ? (
        <ErrorState error={groups.error} onRetry={() => void groups.refetch()} />
      ) : groups.data.length === 0 ? (
        <EmptyState title="Chưa có nhóm quyền nào" description="Tạo nhóm quyền rồi gán cho nhân viên." action={addButton} />
      ) : (
        <Card className="overflow-hidden p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nhóm quyền</TableHead>
                <TableHead>Mô tả</TableHead>
                <TableHead className="text-right">Số quyền</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {groups.data.map((group) => (
                <TableRow key={group.id} className="cursor-pointer" onClick={() => openDialog(group)}>
                  <TableCell>
                    <button type="button" className="min-w-28 text-left font-medium whitespace-normal hover:underline">
                      {group.name}
                    </button>
                  </TableCell>
                  <TableCell className="min-w-40 whitespace-normal text-muted-foreground">
                    {group.description || '—'}
                  </TableCell>
                  <TableCell className="text-right">{group.permissionCodes.length}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      <GroupDialog open={dialogOpen} onOpenChange={setDialogOpen} group={editing} />
    </>
  )
}
