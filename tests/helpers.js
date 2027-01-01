import mongoose from 'mongoose'
import { afterAll, beforeAll, beforeEach } from 'vitest'

import { addDays, todayKey } from '../lib/dates.js'
import { connectDb } from '../server/db.js'
import Room from '../server/models/room.js'
import User from '../server/models/user.js'

export const PASSWORD = 'correct-password'

/** Connects to the test database and empties it before every test. */
export function setUpTestDatabase() {
  beforeAll(async () => {
    await connectDb()
    if (mongoose.connection.name !== 'roombook_test') throw new Error('Wrong database')
  })
  beforeEach(async () => {
    await Promise.all(Object.values(mongoose.models).map((model) => model.deleteMany({})))
  })
  afterAll(() => mongoose.disconnect())
}

let counter = 0

export const createUser = (fields) =>
  User.create({
    name: 'Test User',
    email: `user${++counter}@example.com`,
    password: PASSWORD,
    verified: true,
    ...fields,
  })

export const createRoom = (fields) =>
  Room.create({
    name: 'Test room',
    pricePerNight: 1000,
    description: 'A room',
    address: 'Delhi',
    guestCapacity: 2,
    numOfBeds: 1,
    category: 'Double',
    images: [{ public_id: 'seed/test', url: '/images/rooms/metro-1.jpg' }],
    ...fields,
  })

/** A stay given in days from today. */
export const stay = (room, from, to) => ({
  roomId: room.id,
  checkIn: addDays(todayKey(), from),
  checkOut: addDays(todayKey(), to),
})

/** Calls an API route and returns its status and JSON body. */
export async function call(handler, { method = 'GET', query = {}, body, headers = {} } = {}) {
  const result = { status: 200, body: undefined }
  const res = {
    setHeader: () => res,
    status: (code) => {
      result.status = code
      return res
    },
    json: (data) => {
      result.body = JSON.parse(JSON.stringify(data))
    },
    end: () => {},
  }
  await handler({ method, query, body, headers }, res)
  return result
}
