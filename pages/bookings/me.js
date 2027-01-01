import Link from 'next/link'

import { bookingColumns } from '@/components/bookings/bookingColumns'
import ViewLink from '@/components/bookings/ViewLink'
import Layout from '@/components/layout/Layout'
import DataTable from '@/components/ui/DataTable'
import QueryState from '@/components/ui/QueryState'
import { protectedPage } from '@/server/http/page.js'
import { useGetMyBookingsQuery } from '@/store/api'

export default function MyBookingsPage() {
  const query = useGetMyBookingsQuery()
  return (
    <Layout title="My bookings">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <h1 className="h2 mb-0">My bookings</h1>
        <Link href="/" className="btn btn-outline-primary">
          Find a room
        </Link>
      </div>
      <QueryState query={query}>
        {(bookings) => (
          <DataTable
            columns={bookingColumns}
            rows={bookings}
            emptyText="You have no bookings yet"
            actions={(booking) => <ViewLink href={`/bookings/${booking._id}`} />}
          />
        )}
      </QueryState>
    </Layout>
  )
}

export const getServerSideProps = protectedPage()
