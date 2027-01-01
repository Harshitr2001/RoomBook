import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../server/auth.js', () => ({ getCurrentUser: vi.fn() }))

const { getCurrentUser } = await import('../server/auth.js')
const { default: Booking } = await import('../server/models/booking.js')
const { default: Room } = await import('../server/models/room.js')
const { startCheckout, finishTestCheckout } = await import('../server/services/payments.js')
const { call, createRoom, createUser, stay, setUpTestDatabase } = await import('./helpers.js')

const routes = {
  adminBookings: (await import('../pages/api/admin/bookings/index.js')).default,
  adminBooking: (await import('../pages/api/admin/bookings/[id].js')).default,
  adminRooms: (await import('../pages/api/admin/rooms.js')).default,
  adminUsers: (await import('../pages/api/admin/users/index.js')).default,
  adminUser: (await import('../pages/api/admin/users/[id].js')).default,
  booking: (await import('../pages/api/bookings/[id].js')).default,
  rooms: (await import('../pages/api/rooms/index.js')).default,
  room: (await import('../pages/api/rooms/[id]/index.js')).default,
  reviews: (await import('../pages/api/rooms/[id]/reviews/index.js')).default,
  review: (await import('../pages/api/rooms/[id]/reviews/[reviewId].js')).default,
}

setUpTestDatabase()
beforeEach(() => {
  getCurrentUser.mockResolvedValue(null)
})

const logInAs = (user) => getCurrentUser.mockResolvedValue({ id: user.id, role: user.role, name: user.name })

async function bookAndPay(user, room, from = 2, to = 4) {
  await startCheckout(user, stay(room, from, to))
  const booking = await Booking.findOne({ user: user._id, 'paymentInfo.status': 'pending' })
  await finishTestCheckout(booking.id, user.id, { action: 'pay' })
  return booking
}

describe('admin routes', () => {
  it.each([
    ['adminBookings', 'GET'],
    ['adminBooking', 'DELETE'],
    ['adminRooms', 'GET'],
    ['adminUsers', 'GET'],
    ['adminUser', 'PUT'],
    ['adminUser', 'DELETE'],
    ['rooms', 'POST'],
    ['room', 'PUT'],
    ['room', 'DELETE'],
    ['reviews', 'GET'],
    ['review', 'DELETE'],
  ])('%s %s is closed to guests and normal users', async (name, method) => {
    expect((await call(routes[name], { method })).status).toBe(401)
    logInAs(await createUser())
    expect((await call(routes[name], { method })).status).toBe(403)
  })

  it('never return password hashes or tokens', async () => {
    await createUser({ verifyUserToken: 'secret-token' })
    logInAs(await createUser({ role: 'admin' }))
    const { status, body } = await call(routes.adminUsers)
    expect(status).toBe(200)
    expect(body).toHaveLength(2)
    expect(JSON.stringify(body)).not.toMatch(/"password"|secret-token|\$2[aby]\$/)
  })

  it('do not let an admin remove their own account or role', async () => {
    const admin = await createUser({ role: 'admin' })
    logInAs(admin)
    const query = { id: admin.id }
    const body = { name: admin.name, email: admin.email, role: 'user' }
    expect((await call(routes.adminUser, { method: 'DELETE', query })).status).toBe(400)
    expect((await call(routes.adminUser, { method: 'PUT', query, body })).status).toBe(400)
  })

  it('keep a room that has upcoming bookings', async () => {
    const room = await createRoom()
    await bookAndPay(await createUser(), room)
    logInAs(await createUser({ role: 'admin' }))
    expect((await call(routes.room, { method: 'DELETE', query: { id: room.id } })).status).toBe(409)
  })
})

describe('bookings', () => {
  it('are visible to their owner and to admins only', async () => {
    const owner = await createUser()
    const { id } = await bookAndPay(owner, await createRoom())
    const open = async (user) => {
      logInAs(user)
      return (await call(routes.booking, { query: { id } })).status
    }
    expect(await open(owner)).toBe(200)
    expect(await open(await createUser({ role: 'admin' }))).toBe(200)
    expect(await open(await createUser())).toBe(404)
  })
})

describe('reviews', () => {
  const send = (room, body) => call(routes.reviews, { method: 'PUT', query: { id: room.id }, body })

  it('need a paid booking of that room', async () => {
    const [user, room] = [await createUser(), await createRoom()]
    logInAs(user)
    expect((await send(room, { rating: 5, comment: 'Nice' })).status).toBe(403)
    await startCheckout(user, stay(room, 2, 4))
    expect((await send(room, { rating: 5, comment: 'Nice' })).status).toBe(403)
  })

  it('keep the room rating correct when they are changed and deleted', async () => {
    const [first, second, room] = [await createUser(), await createUser(), await createRoom()]
    await bookAndPay(first, room, 2, 4)
    await bookAndPay(second, room, 4, 6)
    logInAs(first)
    await send(room, { rating: 1, comment: 'Bad' })
    await send(room, { rating: 3, comment: 'Better' })
    logInAs(second)
    await send(room, { rating: 5, comment: 'Great' })

    let saved = await Room.findById(room.id)
    expect([saved.numOfReviews, saved.ratings]).toEqual([2, 4])

    logInAs(await createUser({ role: 'admin' }))
    for (const { id: reviewId } of saved.reviews) {
      await call(routes.review, { method: 'DELETE', query: { id: room.id, reviewId } })
    }
    saved = await Room.findById(room.id)
    expect([saved.numOfReviews, saved.ratings]).toEqual([0, 0])
  })
})

it('unexpected errors do not leak details', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  getCurrentUser.mockRejectedValue(new Error('internal detail'))
  const { status, body } = await call(routes.adminRooms)
  expect(status).toBe(500)
  expect(body).toEqual({ message: 'Something went wrong. Please try again.' })
})
