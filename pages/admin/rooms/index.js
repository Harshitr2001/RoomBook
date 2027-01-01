import Link from 'next/link'

import AdminHeading from '@/components/admin/AdminHeading'
import EditLink from '@/components/admin/EditLink'
import Layout from '@/components/layout/Layout'
import DataTable from '@/components/ui/DataTable'
import DeleteButton from '@/components/ui/DeleteButton'
import QueryState from '@/components/ui/QueryState'
import { formatPrice } from '@/lib/format'
import { protectedPage } from '@/server/http/page.js'
import { useDeleteRoomMutation, useGetAdminRoomsQuery } from '@/store/api'

const columns = [
  {
    label: 'Name',
    value: (room) => room.name,
    render: (room) => <Link href={`/room/${room._id}`}>{room.name}</Link>,
  },
  {
    label: 'Price per night',
    value: (room) => room.pricePerNight,
    render: (room) => formatPrice(room.pricePerNight),
  },
  { label: 'Category', value: (room) => room.category },
  { label: 'Reviews', value: (room) => room.numOfReviews },
]

export default function AdminRoomsPage() {
  const query = useGetAdminRoomsQuery()
  const [deleteRoom] = useDeleteRoomMutation()
  return (
    <Layout title="Rooms">
      <AdminHeading title="Rooms">
        <Link href="/admin/rooms/new" className="btn btn-primary">
          Add a room
        </Link>
      </AdminHeading>
      <QueryState query={query}>
        {(rooms) => (
          <DataTable
            columns={columns}
            rows={rooms}
            emptyText="No rooms yet"
            actions={(room) => (
              <>
                <EditLink href={`/admin/rooms/${room._id}`} label={`Edit ${room.name}`} />
                <DeleteButton
                  label={`Delete ${room.name}`}
                  message="The room, its images and its reviews will be removed. This cannot be undone."
                  onDelete={() => deleteRoom(room._id)}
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
