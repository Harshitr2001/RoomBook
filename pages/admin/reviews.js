import { useState } from 'react'

import AdminHeading from '@/components/admin/AdminHeading'
import Layout from '@/components/layout/Layout'
import DataTable from '@/components/ui/DataTable'
import DeleteButton from '@/components/ui/DeleteButton'
import EmptyState from '@/components/ui/EmptyState'
import Field from '@/components/ui/Field'
import QueryState from '@/components/ui/QueryState'
import Rating from '@/components/ui/Rating'
import { plural } from '@/lib/format'
import { protectedPage } from '@/server/http/page.js'
import { useDeleteReviewMutation, useGetAdminRoomsQuery, useGetRoomReviewsQuery } from '@/store/api'

const columns = [
  { label: 'User', value: (review) => review.name },
  {
    label: 'Rating',
    value: (review) => review.rating,
    render: (review) => <Rating value={review.rating} />,
  },
  { label: 'Comment', value: (review) => review.comment },
]

function RoomReviews({ roomId }) {
  const query = useGetRoomReviewsQuery(roomId)
  const [deleteReview] = useDeleteReviewMutation()
  return (
    <QueryState query={query}>
      {(reviews) => (
        <DataTable
          columns={columns}
          rows={reviews}
          emptyText="This room has no reviews"
          actions={(review) => (
            <DeleteButton
              label="Delete review"
              message={`The review by ${review.name} will be removed and the room rating updated.`}
              onDelete={() => deleteReview({ roomId, reviewId: review._id })}
            />
          )}
        />
      )}
    </QueryState>
  )
}

export default function AdminReviewsPage() {
  const rooms = useGetAdminRoomsQuery()
  const [roomId, setRoomId] = useState('')
  return (
    <Layout title="Reviews">
      <AdminHeading title="Reviews" />
      <QueryState query={rooms}>
        {(list) => (
          <Field
            label="Room"
            name="room"
            className="room-select"
            value={roomId}
            onChange={setRoomId}
            options={[
              { value: '', label: 'Choose a room' },
              ...list.map((room) => ({
                value: room._id,
                label: `${room.name} (${plural(room.numOfReviews, 'review')})`,
              })),
            ]}
          />
        )}
      </QueryState>
      {roomId ? <RoomReviews key={roomId} roomId={roomId} /> : <EmptyState title="Choose a room to see its reviews" />}
    </Layout>
  )
}

export const getServerSideProps = protectedPage({ admin: true })
