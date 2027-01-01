import BookingDetails from '@/components/bookings/BookingDetails'
import Layout from '@/components/layout/Layout'
import { protectedPage } from '@/server/http/page.js'

export default function AdminBookingPage({ id }) {
  return (
    <Layout title="Booking">
      <BookingDetails id={id} isAdmin />
    </Layout>
  )
}

export const getServerSideProps = protectedPage({
  admin: true,
  getProps: ({ params }) => ({ id: params.id }),
})
