import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Loader2, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { z } from 'zod'
import ConfirmDialog from '@/components/ConfirmDialog'
import FieldLabel from '@/components/FieldLabel'
import { ErrorState, LoadingState } from '@/components/states'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { fieldErrors, messageFor } from '@/lib/api/errors'
import { createStaffGroup, deleteStaffGroup, listPermissions, updateStaffGroup } from '@/lib/api/staff'
import type { PermissionResponse, StaffGroupResponse } from '@/lib/api/types'

const schema = z.object({
  name: z.string().trim().min(1, 'Vui lòng nhập tên nhóm.').max(120, 'Tối đa 120 ký tự.'),
  description: z.string().trim().max(500, 'Tối đa 500 ký tự.'),
  permissionCodes: z.array(z.string()),
})

type FormValues = z.infer<typeof schema>

function toValues(group?: StaffGroupResponse | null): FormValues {
  return {
    name: group?.name ?? '',
    description: group?.description ?? '',
    permissionCodes: group?.permissionCodes ?? [],
  }
}

function toSections(permissions: PermissionResponse[]) {
  const sections = new Map<string, PermissionResponse[]>()
  for (const permission of [...permissions].sort((a, b) => a.sort - b.sort)) {
    const section = sections.get(permission.group)
    if (section) section.push(permission)
    else sections.set(permission.group, [permission])
  }
  return [...sections]
}

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  group?: StaffGroupResponse | null
}

export default function GroupDialog({ open, onOpenChange, group }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{group ? 'Sửa nhóm quyền' : 'Thêm nhóm quyền'}</DialogTitle>
          <DialogDescription>Nhân viên trong nhóm có các quyền được chọn.</DialogDescription>
        </DialogHeader>
        {open && <GroupForm group={group} onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  )
}

function GroupForm({ group, onDone }: { group?: StaffGroupResponse | null; onDone: () => void }) {
  const [deleting, setDeleting] = useState(false)
  const permissions = useQuery({ queryKey: ['permissions'], queryFn: listPermissions })

  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: toValues(group) })

  const save = useMutation({
    mutationFn: (values: FormValues) => {
      const input = {
        name: values.name.trim(),
        description: values.description.trim() || null,
        permissionCodes: values.permissionCodes,
      }
      return group ? updateStaffGroup(group.id, input) : createStaffGroup(input)
    },
  })

  const onSubmit = async (values: FormValues) => {
    try {
      await save.mutateAsync(values)
    } catch (error) {
      let mapped = false
      for (const [key, message] of Object.entries(fieldErrors(error))) {
        if (key in toValues()) {
          setError(key as keyof FormValues, { message })
          mapped = true
        }
      }
      if (!mapped) toast.error(messageFor(error))
      return
    }
    toast.success('Đã lưu')
    onDone()
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
      <div className="flex flex-col gap-2">
        <FieldLabel htmlFor="group-name" required>
          Tên nhóm
        </FieldLabel>
        <Input id="group-name" aria-invalid={!!errors.name} {...register('name')} />
        {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
      </div>

      <div className="flex flex-col gap-2">
        <FieldLabel htmlFor="group-description">Mô tả</FieldLabel>
        <Textarea id="group-description" rows={2} aria-invalid={!!errors.description} {...register('description')} />
        {errors.description && <p className="text-sm text-destructive">{errors.description.message}</p>}
      </div>

      <div className="flex flex-col gap-3">
        <FieldLabel>Quyền</FieldLabel>
        {permissions.isPending ? (
          <LoadingState rows={3} />
        ) : permissions.isError ? (
          <ErrorState error={permissions.error} onRetry={() => void permissions.refetch()} />
        ) : (
          <Controller
            control={control}
            name="permissionCodes"
            render={({ field }) => (
              <>
                {toSections(permissions.data).map(([section, items]) => {
                  const codes = items.map((p) => p.code)
                  const others = field.value.filter((code) => !codes.includes(code))
                  return (
                    <div key={section} className="flex flex-col gap-2 rounded-lg border p-3">
                      <Label>
                        <Checkbox
                          aria-label={`Chọn tất cả: ${section}`}
                          checked={codes.every((code) => field.value.includes(code))}
                          onCheckedChange={(checked) => field.onChange(checked === true ? [...others, ...codes] : others)}
                        />
                        {section}
                        <span className="font-normal text-muted-foreground">(chọn tất cả)</span>
                      </Label>
                      <div className="flex flex-col gap-2 pl-6">
                        {items.map((permission) => (
                          <Label key={permission.code} className="font-normal leading-snug">
                            <Checkbox
                              checked={field.value.includes(permission.code)}
                              onCheckedChange={(checked) =>
                                field.onChange(
                                  checked === true
                                    ? [...field.value, permission.code]
                                    : field.value.filter((code) => code !== permission.code),
                                )
                              }
                            />
                            {permission.name}
                          </Label>
                        ))}
                      </div>
                    </div>
                  )
                })}
              </>
            )}
          />
        )}
        {errors.permissionCodes && <p className="text-sm text-destructive">{errors.permissionCodes.message}</p>}
      </div>

      <DialogFooter>
        {group && (
          <Button type="button" variant="destructive" className="sm:mr-auto" onClick={() => setDeleting(true)}>
            <Trash2 data-icon="inline-start" />
            Xóa nhóm
          </Button>
        )}
        <Button type="button" variant="outline" disabled={save.isPending} onClick={onDone}>
          Hủy
        </Button>
        <Button type="submit" disabled={save.isPending}>
          {save.isPending && <Loader2 className="animate-spin" />}
          {group ? 'Lưu thay đổi' : 'Tạo nhóm'}
        </Button>
      </DialogFooter>

      {group && (
        <ConfirmDialog
          open={deleting}
          onOpenChange={setDeleting}
          title="Xóa nhóm quyền"
          description={`Xoá nhóm ${group.name}? Nhân viên trong nhóm sẽ mất các quyền của nhóm này ở lần làm mới phiên tiếp theo (tối đa 15 phút).`}
          confirmLabel="Xóa"
          destructive
          onConfirm={async () => {
            await deleteStaffGroup(group.id)
            toast.success('Đã xóa nhóm quyền')
            onDone()
          }}
        />
      )}
    </form>
  )
}
