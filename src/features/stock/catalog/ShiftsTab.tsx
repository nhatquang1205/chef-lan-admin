import { useQuery } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { EmptyState, ErrorState, LoadingState } from '@/components/states'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { listShifts } from '@/lib/api/stock'
import type { ShiftResponse } from '@/lib/api/types'
import ShiftDialog from './ShiftDialog'

export default function ShiftsTab() {
  const [editing, setEditing] = useState<ShiftResponse | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const shifts = useQuery({ queryKey: ['stock', 'shifts'], queryFn: listShifts })

  const openDialog = (target: ShiftResponse | null) => {
    setEditing(target)
    setDialogOpen(true)
  }

  return (
    <>
      <div className="mb-4 flex justify-end">
        <Button onClick={() => openDialog(null)}>
          <Plus data-icon="inline-start" />
          Thêm ca
        </Button>
      </div>

      {shifts.isPending ? (
        <LoadingState />
      ) : shifts.isError && !shifts.data ? (
        <ErrorState error={shifts.error} onRetry={() => void shifts.refetch()} />
      ) : shifts.data?.length === 0 ? (
        <EmptyState title="Chưa có ca nào" />
      ) : (
        <Card className="overflow-hidden p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tên ca</TableHead>
                <TableHead>Bắt đầu</TableHead>
                <TableHead>Kết thúc</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {shifts.data?.map((shift) => (
                <TableRow key={shift.id} className="cursor-pointer" onClick={() => openDialog(shift)}>
                  <TableCell>
                    <button type="button" className="text-left font-medium hover:underline">
                      {shift.name}
                    </button>
                  </TableCell>
                  <TableCell>{shift.startTime}</TableCell>
                  <TableCell>{shift.endTime}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
      <p className="mt-2 text-sm text-muted-foreground">Mỗi ngày có cùng các ca. Các ca không được trùng giờ.</p>

      <ShiftDialog open={dialogOpen} onOpenChange={setDialogOpen} shift={editing} />
    </>
  )
}
