import { useRouter } from 'next/router'

import Layout from '@/components/layout/Layout'
import RoomCard from '@/components/rooms/RoomCard'
import SearchForm from '@/components/rooms/SearchForm'
import EmptyState from '@/components/ui/EmptyState'
import Pager from '@/components/ui/Pager'
import { plural } from '@/lib/format'
import { connectDb } from '@/server/db.js'
import { toProps } from '@/server/http/page.js'
import { searchRooms } from '@/server/services/rooms.js'

export default function HomePage({ rooms, total, page, pageCount, filters }) {
  const router = useRouter()
  const isFiltered = Object.values(filters).some(Boolean)

  const goToPage = (nextPage) => router.push({ pathname: '/', query: { ...router.query, page: nextPage } })

  return (
    <Layout>
      <h1 className="mb-3">{filters.location ? `Rooms in ${filters.location}` : 'Find your room'}</h1>
      <SearchForm key={JSON.stringify(filters)} initial={filters} />
      <p className="text-secondary mt-4">
        {plural(total, 'room')} {isFiltered ? 'found' : 'to choose from'}
      </p>
      {rooms.length > 0 ? (
        <div className="room-grid">
          {rooms.map((room, index) => (
            <RoomCard key={room._id} room={room} priority={index < 3} />
          ))}
        </div>
      ) : (
        <EmptyState title="No rooms found">
          <p className="mb-0">Try another city, fewer guests or any room type.</p>
        </EmptyState>
      )}
      <Pager page={page} pageCount={pageCount} onChange={goToPage} />
    </Layout>
  )
}

export async function getServerSideProps({ query }) {
  await connectDb()
  const text = (value) => (typeof value === 'string' ? value : '')
  const filters = {
    location: text(query.location),
    guests: text(query.guests),
    category: text(query.category),
  }
  return { props: { ...toProps(await searchRooms(query)), filters } }
}
