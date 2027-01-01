import BookingDetails from '@/components/bookings/BookingDetails'
import Layout from '@/components/layout/Layout'
import { protectedPage } from '@/server/http/page.js'

export default function BookingPage({ id }) {
  return (
    <Layout title="Booking">
      <BookingDetails id={id} />
    </Layout>
  )
}

export const getServerSideProps = protectedPage({ getProps: ({ params }) => ({ id: params.id }) })
