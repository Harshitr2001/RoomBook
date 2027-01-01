import AdminHeading from '@/components/admin/AdminHeading'
import { bookingColumns } from '@/components/bookings/bookingColumns'
import ViewLink from '@/components/bookings/ViewLink'
import Layout from '@/components/layout/Layout'
import DataTable from '@/components/ui/DataTable'
import DeleteButton from '@/components/ui/DeleteButton'
import QueryState from '@/components/ui/QueryState'
import { protectedPage } from '@/server/http/page.js'
import { useDeleteBookingMutation, useGetAdminBookingsQuery } from '@/store/api'

const columns = [
  {
    label: 'Guest',
    value: (booking) => booking.user?.name ?? 'Deleted user',
    searchText: (booking) => `${booking._id} ${booking.user?.email ?? ''}`,
  },
  ...bookingColumns,
]

export default function AdminBookingsPage() {
  const query = useGetAdminBookingsQuery()
  const [deleteBooking] = useDeleteBookingMutation()
  return (
    <Layout title="Bookings">
      <AdminHeading title="Bookings" />
      <QueryState query={query}>
        {(bookings) => (
          <DataTable
            columns={columns}
            rows={bookings}
            emptyText="No bookings yet"
            actions={(booking) => (
              <>
                <ViewLink href={`/admin/bookings/${booking._id}`} />
                <DeleteButton
                  label="Delete booking"
                  message="The dates become free again. The payment is not refunded automatically."
                  onDelete={() => deleteBooking(booking._id)}
                />
              </>
            )}
          />
        )}
      </QueryState>
    </Layout>
  )
}

export const getServerSideProps = protectedPage({ admin: true })
