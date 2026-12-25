import { useQuery } from '@tanstack/react-query'
import { Pencil } from 'lucide-react'
import { useEffect, useState } from 'react'
import PageHeader from '@/components/PageHeader'
import { ErrorState, LoadingState } from '@/components/states'
import { Button } from '@/components/ui/button'
import { getCurrentSession } from '@/lib/api/stock'
import type { SessionResponse } from '@/lib/api/types'
import { formatDay, formatShopTime } from '@/lib/stockTime'
import SessionLines from '../SessionLines'
import { clearOthers } from './closeDraft'
import CloseForm from './CloseForm'
import FirstShift from './FirstShift'
import PendingBatches from './PendingBatches'
import TakeOverCard from './TakeOverCard'
import { SHIFT_REFRESH } from './usePendingBatches'

function SessionView({ session }: { session: SessionResponse }) {
  const [closing, setClosing] = useState(false)
  const open = session.status === 'Open'

  if (closing) return <CloseForm session={session} onDone={() => setClosing(false)} />

  return (
    <div className="flex max-w-4xl flex-col gap-6">
      <div>
        <h2 className="text-lg font-semibold">
          {session.shiftName} · {formatDay(session.businessDate)}
        </h2>
        <p className="text-sm text-muted-foreground">
          {open
            ? `Mở lúc ${formatShopTime(session.openedAt)} bởi ${session.openedByName}`
            : `Kết ca bởi ${session.closedByName} lúc ${formatShopTime(session.closedAt!)}`}
        </p>
      </div>

      {open && <PendingBatches />}

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">{open ? 'Trong ca' : 'Số liệu kết ca'}</h2>
        <SessionLines lines={session.lines} open={open} />
      </section>

      {open ? (
        <Button className="w-full sm:w-auto sm:self-start" onClick={() => setClosing(true)}>
          Kết ca
        </Button>
      ) : (
        <>
          <Button variant="outline" className="w-full sm:w-auto sm:self-start" onClick={() => setClosing(true)}>
            <Pencil data-icon="inline-start" />
            Sửa kết ca
          </Button>
          {/* A correction changes the outgoing counts, so the take-over form starts over. */}
          <TakeOverCard key={session.closedAt} session={session} />
        </>
      )}
    </div>
  )
}

export default function ShiftPage() {
  const current = useQuery({ queryKey: ['stock', 'current'], queryFn: getCurrentSession, ...SHIFT_REFRESH })

  // Only from an answer fetched now: a cached one could name an older session than the draft's.
  const fresh = current.isFetchedAfterMount && !current.isError
  const sessionId = current.data?.session?.id
  useEffect(() => {
    if (fresh) clearOthers(sessionId)
  }, [fresh, sessionId])

  return (
    <>
      <PageHeader title="Ca bán hàng" />
      {current.isPending ? (
        <LoadingState />
      ) : current.isError && !current.data ? (
        <ErrorState error={current.error} onRetry={() => void current.refetch()} />
      ) : current.data?.session ? (
        <SessionView key={current.data.session.id} session={current.data.session} />
      ) : (
        <FirstShift />
      )}
    </>
  )
}
