import Image from 'next/image'
import Link from 'next/link'
import { BsGeoAlt } from 'react-icons/bs'

import { formatPrice, plural } from '@/lib/format'
import Rating from '../ui/Rating'

export default function RoomCard({ room, priority }) {
  return (
    <article className="room-card">
      <div className="room-card-image">
        <Image
          src={room.images[0].url}
          alt=""
          fill
          sizes="(max-width: 576px) 100vw, (max-width: 992px) 50vw, 400px"
          preload={priority}
        />
      </div>
      <div className="room-card-body">
        <h2 className="h5 mb-1">
          <Link href={`/room/${room._id}`} className="stretched-link">
            {room.name}
          </Link>
        </h2>
        <p className="text-secondary small mb-2">
          <BsGeoAlt aria-hidden="true" /> {room.address}
        </p>
        <p className="small mb-3">
          {room.category} room, {plural(room.guestCapacity, 'guest')}
        </p>
        <div className="d-flex justify-content-between align-items-end mt-auto">
          <div className="small text-secondary">
            <Rating value={room.ratings} />
            <div>{plural(room.numOfReviews, 'review')}</div>
          </div>
          <div>
            <strong className="fs-5">{formatPrice(room.pricePerNight)}</strong>
            <span className="text-secondary small"> / night</span>
          </div>
        </div>
      </div>
    </article>
  )
}
