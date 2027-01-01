import { BsGeoAlt } from 'react-icons/bs'

import Layout from '@/components/layout/Layout'
import BookingCard from '@/components/rooms/BookingCard'
import Reviews from '@/components/rooms/Reviews'
import RoomFeatures from '@/components/rooms/RoomFeatures'
import RoomGallery from '@/components/rooms/RoomGallery'
import Rating from '@/components/ui/Rating'
import { plural } from '@/lib/format'
import { getCurrentUser } from '@/server/auth.js'
import { connectDb } from '@/server/db.js'
import { AppError } from '@/server/errors.js'
import { toProps } from '@/server/http/page.js'
import { hasPaidBooking } from '@/server/services/bookings.js'
import { getRoom } from '@/server/services/rooms.js'

export default function RoomPage({ room, canReview, ownReview }) {
  return (
    <Layout title={room.name}>
      <h1 className="mb-2">{room.name}</h1>
      <p className="text-secondary mb-1">
        <BsGeoAlt aria-hidden="true" /> {room.address}
      </p>
      <p>
        <Rating value={room.ratings} /> <span className="text-secondary">{plural(room.numOfReviews, 'review')}</span>
      </p>
      <RoomGallery room={room} />
      <div className="room-layout">
        <div>
          <h2 className="h4">About this room</h2>
          <p className="room-description">{room.description}</p>
          <h2 className="h4 mt-4">Features</h2>
          <RoomFeatures room={room} />
          <hr className="my-4" />
          <Reviews room={room} canReview={canReview} ownReview={ownReview} />
        </div>
        <BookingCard key={room._id} room={room} />
      </div>
    </Layout>
  )
}

export async function getServerSideProps({ req, res, params }) {
  await connectDb()
  let room
  try {
    room = await getRoom(params.id)
  } catch (error) {
    if (error instanceof AppError) return { notFound: true }
    throw error
  }

  const user = await getCurrentUser(req, res)
  const ownReview = user && room.reviews.find((review) => review.user.equals(user.id))
  return {
    props: toProps({
      room: {
        ...room.toObject(),
        user: undefined,
        reviews: room.reviews.map(({ _id, name, rating, comment }) => ({ _id, name, rating, comment })),
      },
      canReview: Boolean(user) && (await hasPaidBooking(room._id, user.id)),
      ownReview: ownReview ?? null,
    }),
  }
}
