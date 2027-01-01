import { BsCheckLg, BsDoorClosed, BsPeople, BsXLg } from 'react-icons/bs'

import { plural } from '@/lib/format'
import { ROOM_FEATURES } from '@/lib/rules'

export default function RoomFeatures({ room }) {
  return (
    <ul className="room-features">
      <li>
        <BsPeople aria-hidden="true" /> {plural(room.guestCapacity, 'guest')}
      </li>
      <li>
        <BsDoorClosed aria-hidden="true" /> {plural(room.numOfBeds, 'bed')}, {room.category.toLowerCase()} room
      </li>
      {ROOM_FEATURES.map(({ field, label }) => (
        <li key={field} className={room[field] ? '' : 'is-missing'}>
          {room[field] ? (
            <BsCheckLg className="text-success" aria-hidden="true" />
          ) : (
            <BsXLg aria-hidden="true" />
          )}
          {room[field] ? label : `No ${label === 'AC' ? label : label.toLowerCase()}`}
        </li>
      ))}
    </ul>
  )
}
