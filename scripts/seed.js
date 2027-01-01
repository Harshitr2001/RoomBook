// Fills the local database with demo data. Everything in that database is replaced.
import { existsSync } from 'node:fs'

import mongoose from 'mongoose'

import { addDays, countNights, fromDateKey, listNights, todayKey } from '../lib/dates.js'

const ALLOWED_DATABASES = ['roombook', 'roombook_test']
const LOCAL_HOSTS = ['127.0.0.1', 'localhost', '[::1]']
const DEMO_PASSWORD = 'roombook123'

if (existsSync('.env')) process.loadEnvFile('.env')

function assertSafeDatabase() {
  const { host, pathname } = new URL(process.env.DB_URI ?? 'mongodb://missing')
  const hostName = host.replace(/:\d+$/, '')
  if (process.env.NODE_ENV === 'production') {
    throw new Error('The seed script does not run in production.')
  }
  if (!LOCAL_HOSTS.includes(hostName) || !ALLOWED_DATABASES.includes(pathname.slice(1))) {
    throw new Error('The seed script only runs on a local database named "roombook".')
  }
}

assertSafeDatabase()

const { connectDb } = await import('../server/db.js')
const { default: User } = await import('../server/models/user.js')
const { default: Room } = await import('../server/models/room.js')
const { default: Booking } = await import('../server/models/booking.js')
const { default: RoomNight } = await import('../server/models/roomNight.js')

const people = [
  { name: 'Demo Admin', email: 'admin@roombook.test', role: 'admin' },
  { name: 'Demo Guest', email: 'guest@roombook.test' },
  { name: 'Second Guest', email: 'guest2@roombook.test' },
]

const roomImages = (name) =>
  [1, 2].map((number) => ({
    public_id: `seed/${name}-${number}`,
    url: `/images/rooms/${name}-${number}.jpg`,
  }))

const rooms = [
  {
    name: 'Lakeside Double Room',
    images: roomImages('lake-view'),
    address: 'Fateh Sagar Road, Udaipur, Rajasthan',
    description:
      'A bright double room with a wide window over the lake. There is a reading chair by the window and a desk for laptops.\n\nThe old town is a ten minute ride away.',
    pricePerNight: 3200,
    category: 'Double',
    guestCapacity: 2,
    numOfBeds: 1,
    internet: true,
    meal: true,
    AC: true,
    roomCleaning: true,
  },
  {
    name: 'Old City Twin Room',
    images: roomImages('old-city'),
    address: 'Johari Bazaar, Jaipur, Rajasthan',
    description:
      'Two single beds in a warm, quiet room above the market street. Good for friends who want to walk to the main sights.',
    pricePerNight: 1800,
    category: 'Double',
    guestCapacity: 3,
    numOfBeds: 2,
    internet: true,
    meal: false,
    AC: true,
    roomCleaning: true,
  },
  {
    name: 'Palm Beach Room',
    images: roomImages('beach'),
    address: 'Palolem Beach Road, Canacona, Goa',
    description: 'Wake up to the sea. The beach is a two minute walk, and breakfast is served on the veranda.',
    pricePerNight: 4100,
    category: 'Double',
    guestCapacity: 2,
    numOfBeds: 1,
    internet: true,
    meal: true,
    AC: false,
    roomCleaning: true,
  },
  {
    name: 'Hill Station Family Room',
    images: roomImages('hill'),
    address: 'Mall Road, Manali, Himachal Pradesh',
    description: 'A wooden room with two beds and a view of the valley. Extra blankets are in the cupboard.',
    pricePerNight: 2700,
    category: 'Double',
    guestCapacity: 4,
    numOfBeds: 2,
    internet: true,
    meal: true,
    AC: false,
    roomCleaning: true,
  },
  {
    name: 'Metro Single Room',
    images: roomImages('metro'),
    address: 'Connaught Place, New Delhi, Delhi',
    description: 'A compact room for one, high above the city and three minutes from the metro station.',
    pricePerNight: 2200,
    category: 'Single',
    guestCapacity: 1,
    numOfBeds: 1,
    internet: true,
    meal: false,
    AC: true,
    roomCleaning: true,
  },
  {
    name: 'Garden Family Room',
    images: roomImages('garden'),
    address: 'Koregaon Park, Pune, Maharashtra',
    description: 'A ground floor room that opens onto a shared garden. There is space for two children to play outside.',
    pricePerNight: 2900,
    category: 'Double',
    guestCapacity: 5,
    numOfBeds: 2,
    internet: true,
    meal: true,
    AC: true,
    roomCleaning: false,
  },
  {
    name: 'Courtyard Single Room',
    images: roomImages('courtyard'),
    address: 'Fort Road, Jodhpur, Rajasthan',
    description: 'A simple room facing the inner courtyard of a restored house. Quiet, cool and close to the fort.',
    pricePerNight: 1400,
    category: 'Single',
    guestCapacity: 1,
    numOfBeds: 1,
    internet: false,
    meal: false,
    AC: false,
    roomCleaning: true,
  },
  {
    name: 'Terrace Group Room',
    images: roomImages('terrace'),
    address: 'Indiranagar, Bengaluru, Karnataka',
    description: 'The largest room in the house, with its own terrace. It sleeps six and has a small kitchen corner.',
    pricePerNight: 5200,
    category: 'Double',
    guestCapacity: 6,
    numOfBeds: 3,
    internet: true,
    meal: true,
    AC: true,
    roomCleaning: true,
  },
]

// Days are counted from today.
const stays = [
  { room: 0, guest: 1, from: -20, to: -17 },
  { room: 1, guest: 1, from: -40, to: -38 },
  { room: 0, guest: 2, from: 3, to: 6 },
  { room: 2, guest: 1, from: 10, to: 14 },
  { room: 3, guest: 2, from: -9, to: -6 },
]

const reviews = [
  { room: 0, guest: 1, rating: 5, comment: 'The view in the morning is lovely and the room was very clean.' },
  { room: 1, guest: 1, rating: 4, comment: 'Great place to explore the old city. A little noisy until nine.' },
  { room: 3, guest: 2, rating: 4, comment: 'Warm room, good food. Carry a jacket, even in summer.' },
]

async function seed() {
  await connectDb()
  await Promise.all([User, Room, Booking, RoomNight].map((model) => model.deleteMany({})))

  const users = await User.create(
    people.map((person) => ({ ...person, password: DEMO_PASSWORD, verified: true })),
  )
  const savedRooms = await Room.create(rooms.map((room) => ({ ...room, user: users[0]._id })))

  for (const { room, guest, from, to } of stays) {
    const checkIn = addDays(todayKey(), from)
    const checkOut = addDays(todayKey(), to)
    const nights = countNights(checkIn, checkOut)
    const bookedAt = new Date(fromDateKey(addDays(todayKey(), Math.min(from, 0) - 2)))
    const booking = await Booking.create({
      room: savedRooms[room]._id,
      user: users[guest]._id,
      checkInDate: fromDateKey(checkIn),
      checkOutDate: fromDateKey(checkOut),
      daysOfStay: nights,
      amountPaid: nights * savedRooms[room].pricePerNight,
      paymentInfo: { id: 'seed_payment', status: 'paid' },
      paidAt: bookedAt,
      createdAt: bookedAt,
    })
    await RoomNight.create(
      listNights(checkIn, checkOut).map((night) => ({ room: booking.room, night, booking: booking._id })),
    )
  }

  for (const { room, guest, rating, comment } of reviews) {
    savedRooms[room].reviews.push({ user: users[guest]._id, name: users[guest].name, rating, comment })
    savedRooms[room].updateRating()
    await savedRooms[room].save()
  }

  console.log(`Added ${users.length} users, ${savedRooms.length} rooms and ${stays.length} bookings.`)
  console.log(`\nLocal demo logins, password ${DEMO_PASSWORD}:`)
  for (const { name, email } of people) console.log(`  ${name}: ${email}`)
}

try {
  await seed()
} finally {
  await mongoose.disconnect()
}
