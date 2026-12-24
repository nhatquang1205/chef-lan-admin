import { Link } from 'react-router'
import { EmptyState } from '@/components/states'
import { Button } from '@/components/ui/button'

export default function ForbiddenPage() {
  return (
    <EmptyState
      title="Bạn không có quyền xem trang này"
      action={
        <Button asChild variant="outline">
          <Link to="/">Về trang chủ</Link>
        </Button>
      }
    />
  )
}
