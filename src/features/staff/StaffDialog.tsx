import { useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery } from '@tanstack/react-query'
import { KeyRound, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { z } from 'zod'
import ConfirmDialog from '@/components/ConfirmDialog'
import FieldLabel from '@/components/FieldLabel'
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { fieldErrors, messageFor } from '@/lib/api/errors'
import { createStaff, listPermissions, listStaffGroups, resetStaffPassword, updateStaff } from '@/lib/api/staff'
import type { StaffAdminResponse } from '@/lib/api/types'
import { useAuth } from '@/lib/auth/context'

const baseSchema = z.object({
  displayName: z.string().trim().min(1, 'Vui lòng nhập họ tên.').max(200, 'Tối đa 200 ký tự.'),
  jobTitle: z.string().trim().max(120, 'Tối đa 120 ký tự.'),
  role: z.enum(['Staff', 'Admin']),
  groupIds: z.array(z.number()),
  isActive: z.boolean(),
})

const createSchema = baseSchema.extend({
  email: z.string().trim().min(1, 'Vui lòng nhập email.').max(254, 'Tối đa 254 ký tự.').pipe(z.email('Email không hợp lệ.')),
})

const editSchema = baseSchema.extend({ email: z.string() })

type FormValues = z.infer<typeof editSchema>

function toValues(staff?: StaffAdminResponse | null): FormValues {
  return {
    email: staff?.email ?? '',
    displayName: staff?.displayName ?? '',
    jobTitle: staff?.jobTitle ?? '',
    role: staff?.role ?? 'Staff',
    groupIds: staff?.groups.map((g) => g.id) ?? [],
    isActive: staff?.isActive ?? true,
  }
}

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  staff?: StaffAdminResponse | null
}

export default function StaffDialog({ open, onOpenChange, staff }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{staff ? 'Sửa nhân viên' : 'Thêm nhân viên'}</DialogTitle>
          <DialogDescription className="break-all">{staff ? staff.email : 'Tạo tài khoản đăng nhập trang quản trị.'}</DialogDescription>
        </DialogHeader>
        {open && <StaffForm staff={staff} onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  )
}

function StaffForm({ staff, onDone }: { staff?: StaffAdminResponse | null; onDone: () => void }) {
  const { user } = useAuth()
  const isAdmin = user?.role === 'Admin'
  const isSelf = !!staff && staff.id === user?.id
  const readOnly = staff?.role === 'Admin' && !isAdmin
  const [resetting, setResetting] = useState(false)

  const groups = useQuery({ queryKey: ['staff-groups'], queryFn: listStaffGroups })
  const permissions = useQuery({ queryKey: ['permissions'], queryFn: listPermissions })

  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(staff ? editSchema : createSchema), defaultValues: toValues(staff) })

  const role = useWatch({ control, name: 'role' })
  const groupIds = useWatch({ control, name: 'groupIds' })

  const save = useMutation({
    mutationFn: (values: FormValues) => {
      const input = {
        displayName: values.displayName.trim(),
        jobTitle: values.jobTitle.trim() || null,
        role: values.role,
        groupIds: values.groupIds,
      }
      return staff
        ? updateStaff(staff.id, { ...input, isActive: values.isActive })
        : createStaff({ ...input, email: values.email.trim() })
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
    toast.success(staff ? 'Đã lưu' : 'Đã tạo tài khoản')
    onDone()
  }

  const effectivePermissions = () => {
    if (role === 'Admin') return 'Toàn bộ quyền'
    if (!groups.data || !permissions.data) return '…'
    const codes = new Set(groups.data.filter((g) => groupIds.includes(g.id)).flatMap((g) => g.permissionCodes))
    const names = permissions.data
      .filter((p) => codes.has(p.code))
      .sort((a, b) => a.sort - b.sort)
      .map((p) => p.name)
    return names.length > 0 ? names.join(', ') : 'Chưa có quyền nào'
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
      {readOnly && <p className="text-sm text-muted-foreground">Chỉ Admin mới sửa được tài khoản Admin.</p>}

      <div className="flex flex-col gap-2">
        <FieldLabel htmlFor="staff-email" required={!staff}>
          Email
        </FieldLabel>
        {staff ? (
          <p id="staff-email" className="break-all">
            {staff.email}
          </p>
        ) : (
          <Input id="staff-email" type="email" autoComplete="off" aria-invalid={!!errors.email} {...register('email')} />
        )}
        {errors.email && <p className="text-sm text-destructive">{errors.email.message}</p>}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <FieldLabel htmlFor="staff-name" required>
            Họ tên
          </FieldLabel>
          <Input id="staff-name" readOnly={readOnly} aria-invalid={!!errors.displayName} {...register('displayName')} />
          {errors.displayName && <p className="text-sm text-destructive">{errors.displayName.message}</p>}
        </div>
        <div className="flex flex-col gap-2">
          <FieldLabel htmlFor="staff-title">Chức danh</FieldLabel>
          <Input id="staff-title" readOnly={readOnly} aria-invalid={!!errors.jobTitle} {...register('jobTitle')} />
          {errors.jobTitle && <p className="text-sm text-destructive">{errors.jobTitle.message}</p>}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <FieldLabel htmlFor="staff-role" required>
            Vai trò
          </FieldLabel>
          <Controller
            control={control}
            name="role"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange} disabled={readOnly || isSelf}>
                <SelectTrigger id="staff-role" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Staff">Nhân viên</SelectItem>
                  {(isAdmin || staff?.role === 'Admin') && <SelectItem value="Admin">Admin</SelectItem>}
                </SelectContent>
              </Select>
            )}
          />
          {errors.role && <p className="text-sm text-destructive">{errors.role.message}</p>}
        </div>
        {staff && (
          <div className="flex flex-col gap-2">
            <FieldLabel htmlFor="staff-active">Đang hoạt động</FieldLabel>
            <div className="flex h-8 items-center">
              <Controller
                control={control}
                name="isActive"
                render={({ field }) => (
                  <Switch
                    id="staff-active"
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    disabled={readOnly || isSelf}
                  />
                )}
              />
            </div>
          </div>
        )}
      </div>
      {isSelf && !readOnly && (
        <p className="text-sm text-muted-foreground">Không thể tự đổi vai trò hoặc tự khoá tài khoản.</p>
      )}

      <div className="flex flex-col gap-2">
        <FieldLabel>Nhóm quyền</FieldLabel>
        {groups.isPending ? (
          <p className="text-sm text-muted-foreground">Đang tải…</p>
        ) : groups.isError ? (
          <p className="text-sm text-destructive">{messageFor(groups.error)}</p>
        ) : groups.data.length === 0 ? (
          <p className="text-sm text-muted-foreground">Chưa có nhóm quyền nào.</p>
        ) : (
          <Controller
            control={control}
            name="groupIds"
            render={({ field }) => (
              <div className="flex flex-col gap-2">
                {groups.data.map((group) => (
                  <Label key={group.id} className="font-normal">
                    <Checkbox
                      checked={field.value.includes(group.id)}
                      disabled={readOnly}
                      onCheckedChange={(checked) =>
                        field.onChange(
                          checked === true ? [...field.value, group.id] : field.value.filter((id) => id !== group.id),
                        )
                      }
                    />
                    {group.name}
                  </Label>
                ))}
              </div>
            )}
          />
        )}
        {errors.groupIds && <p className="text-sm text-destructive">{errors.groupIds.message}</p>}
      </div>

      <p className="text-sm text-muted-foreground">
        <span className="font-medium text-foreground">Quyền hiệu lực:</span> {effectivePermissions()}
      </p>

      {!staff && (
        <p className="text-sm text-muted-foreground">
          Tài khoản dùng mật khẩu tạm mặc định của hệ thống và phải đổi mật khẩu khi đăng nhập lần đầu.
        </p>
      )}

      <DialogFooter>
        {staff && !isSelf && !readOnly && (
          <Button type="button" variant="outline" className="sm:mr-auto" onClick={() => setResetting(true)}>
            <KeyRound data-icon="inline-start" />
            Đặt lại mật khẩu
          </Button>
        )}
        <Button type="button" variant="outline" disabled={save.isPending} onClick={onDone}>
          {readOnly ? 'Đóng' : 'Hủy'}
        </Button>
        {!readOnly && (
          <Button type="submit" disabled={save.isPending}>
            {save.isPending && <Loader2 className="animate-spin" />}
            {staff ? 'Lưu thay đổi' : 'Tạo tài khoản'}
          </Button>
        )}
      </DialogFooter>

      {staff && (
        <ConfirmDialog
          open={resetting}
          onOpenChange={setResetting}
          title="Đặt lại mật khẩu"
          description={`Đặt lại mật khẩu cho ${staff.displayName}? Tài khoản sẽ bị đăng xuất khỏi mọi phiên và phải đăng nhập bằng mật khẩu tạm mặc định rồi đổi mật khẩu.`}
          confirmLabel="Đặt lại mật khẩu"
          onConfirm={async () => {
            await resetStaffPassword(staff.id)
            toast.success('Đã đặt lại mật khẩu')
          }}
        />
      )}
    </form>
  )
}
