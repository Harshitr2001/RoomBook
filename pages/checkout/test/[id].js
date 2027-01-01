import { useRouter } from 'next/router'
import Alert from 'react-bootstrap/Alert'
import Button from 'react-bootstrap/Button'
import { toast } from 'react-toastify'

import Layout from '@/components/layout/Layout'
import { formatPrice, plural } from '@/lib/format'
import { protectedPage } from '@/server/http/page.js'
import { getTestCheckout } from '@/server/services/payments.js'
import { getErrorMessage, useFinishTestPaymentMutation } from '@/store/api'

export default function TestCheckoutPage({ booking }) {
  const router = useRouter()
  const [finishPayment, { isLoading }] = useFinishTestPaymentMutation()

  const finish = async (action) => {
    try {
      await finishPayment({ id: booking._id, action }).unwrap()
      router.replace(action === 'pay' ? `/bookings/${booking._id}` : `/room/${booking.room._id}`)
    } catch (error) {
      toast.error(getErrorMessage(error))
    }
  }

  return (
    <Layout title="Test payment">
      <div className="form-card">
        <Alert variant="warning">
          <strong>Local test mode.</strong> Stripe is not configured, so no money moves. This page does not
          exist in production.
        </Alert>
        <h1 className="h3">Pay {formatPrice(booking.amountPaid)}</h1>
        <p>
          {booking.room.name}, {plural(booking.daysOfStay, 'night')}
        </p>
        <div className="d-grid gap-2">
          <Button size="lg" disabled={isLoading} onClick={() => finish('pay')}>
            Simulate a successful payment
          </Button>
          <Button variant="outline-secondary" disabled={isLoading} onClick={() => finish('cancel')}>
            Cancel the payment
          </Button>
        </div>
      </div>
    </Layout>
  )
}

export const getServerSideProps = protectedPage({
  async getProps({ params }, user) {
    const booking = await getTestCheckout(params.id, user.id)
    return { booking: await booking.populate('room', 'name') }
  },
})
