import { formatDate } from '@/lib/dates'
import { formatPrice } from '@/lib/format'
import PaymentBadge, { paymentLabel } from './PaymentBadge'

/** Columns shared by "My bookings" and the admin booking list. */
export const bookingColumns = [
  { label: 'Room', value: (booking) => booking.room?.name ?? 'Deleted room' },
  {
    label: 'Check-in',
    value: (booking) => booking.checkInDate,
    render: (booking) => formatDate(booking.checkInDate),
    searchText: (booking) => formatDate(booking.checkInDate),
  },
  {
    label: 'Check-out',
    value: (booking) => booking.checkOutDate,
    render: (booking) => formatDate(booking.checkOutDate),
    searchText: (booking) => formatDate(booking.checkOutDate),
  },
  {
    label: 'Amount',
    value: (booking) => booking.amountPaid,
    render: (booking) => formatPrice(booking.amountPaid),
  },
  {
    label: 'Status',
    value: paymentLabel,
    render: (booking) => <PaymentBadge booking={booking} />,
  },
]
