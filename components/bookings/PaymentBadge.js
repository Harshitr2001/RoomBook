import Badge from 'react-bootstrap/Badge'

export const isPending = (booking) => booking.paymentInfo.status === 'pending'

export const paymentLabel = (booking) => (isPending(booking) ? 'Waiting for payment' : 'Paid')

export default function PaymentBadge({ booking }) {
  return (
    <Badge bg={isPending(booking) ? 'warning' : 'success'} text={isPending(booking) ? 'dark' : 'light'}>
      {paymentLabel(booking)}
    </Badge>
  )
}
