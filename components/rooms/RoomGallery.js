import Image from 'next/image'
import Carousel from 'react-bootstrap/Carousel'

export default function RoomGallery({ room }) {
  const hasMany = room.images.length > 1
  return (
    <Carousel className="room-gallery" data-bs-theme="dark" interval={null} controls={hasMany} indicators={hasMany}>
      {room.images.map((image, index) => (
        <Carousel.Item key={image.public_id}>
          <div className="room-gallery-image">
            <Image
              src={image.url}
              alt={`${room.name}, picture ${index + 1} of ${room.images.length}`}
              fill
              sizes="(max-width: 1320px) 100vw, 1296px"
              preload={index === 0}
            />
          </div>
        </Carousel.Item>
      ))}
    </Carousel>
  )
}
