import Image from 'next/image'
import Link from 'next/link'
import Alert from 'react-bootstrap/Alert'
import Button from 'react-bootstrap/Button'
import { BsPrinter } from 'react-icons/bs'

import { formatDate } from '@/lib/dates'
import { formatPrice, plural } from '@/lib/format'
import { useGetBookingQuery } from '@/store/api'
import QueryState from '../ui/QueryState'
import PaymentBadge, { isPending } from './PaymentBadge'

const POLL_MS = 4000

function PendingNotice({ booking }) {
  const isOver = new Date(booking.holdExpiresAt) < new Date()
  if (isOver) {
    return (
      <Alert variant="warning" className="no-print">
        This booking was not paid in time and the dates are free again.
      </Alert>
    )
  }
  return (
    <Alert variant="info" className="no-print">
      We are waiting for the payment. This page updates by itself. If you left the payment page,
      book the room again to get a new one.
    </Alert>
  )
}

function Details({ booking, isAdmin }) {
  const { room, user } = booking
  return (
    <article className="detail-card">
      <header className="d-flex flex-wrap justify-content-between gap-3 mb-4">
        <div>
          <h1 className="h3 mb-1">Booking</h1>
          <p className="text-secondary small mb-0 text-break">No. {booking._id}</p>
        </div>
        <div className="d-flex align-items-center gap-3">
          <PaymentBadge booking={booking} />
          <Button variant="outline-primary" size="sm" className="no-print" onClick={() => window.print()}>
            <BsPrinter className="me-2" aria-hidden="true" />
            Print
          </Button>
        </div>
      </header>
      {isPending(booking) && <PendingNotice booking={booking} />}

      {room ? (
        <div className="booked-room">
          <Image src={room.images[0].url} alt="" width={120} height={80} loading="eager" />
          <div>
            <Link href={`/room/${room._id}`} className="fw-semibold">
              {room.name}
            </Link>
            <p className="text-secondary small mb-0">{room.address}</p>
          </div>
        </div>
      ) : (
        <p className="text-secondary">This room is no longer offered.</p>
      )}

      <dl className="detail-list">
        <dt>Guest</dt>
        <dd>
          {user?.name ?? 'Deleted user'}
          {user && <div className="text-secondary small">{user.email}</div>}
        </dd>
        <dt>Check-in</dt>
        <dd>{formatDate(booking.checkInDate)}</dd>
        <dt>Check-out</dt>
        <dd>{formatDate(booking.checkOutDate)}</dd>
        <dt>Stay</dt>
        <dd>{plural(booking.daysOfStay, 'night')}</dd>
        <dt>{isPending(booking) ? 'Amount due' : 'Amount paid'}</dt>
        <dd>
          <strong>{formatPrice(booking.amountPaid)}</strong>
        </dd>
        {booking.paidAt && (
          <>
            <dt>Paid on</dt>
            <dd>{formatDate(booking.paidAt)}</dd>
          </>
        )}
        {isAdmin && booking.paymentInfo.id && (
          <>
            <dt>Payment ID</dt>
            <dd className="text-break">{booking.paymentInfo.id}</dd>
          </>
        )}
      </dl>
    </article>
  )
}

export default function BookingDetails({ id, isAdmin = false }) {
  const current = useGetBookingQuery(id)
  const waiting = current.data && isPending(current.data) && new Date(current.data.holdExpiresAt) > new Date()
  // Stripe confirms through a webhook, which can arrive just after the guest returns.
  useGetBookingQuery(id, { pollingInterval: waiting ? POLL_MS : 0 })

  return <QueryState query={current}>{(booking) => <Details booking={booking} isAdmin={isAdmin} />}</QueryState>
}
