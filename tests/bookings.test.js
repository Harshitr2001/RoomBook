import { describe, expect, it } from 'vitest'

import { addDays, listNights, todayKey } from '../lib/dates.js'
import Booking from '../server/models/booking.js'
import RoomNight from '../server/models/roomNight.js'
import { confirmBooking, getBookedNights } from '../server/services/bookings.js'
import { deleteBooking, finishTestCheckout, startCheckout } from '../server/services/payments.js'
import { createRoom, createUser, stay, setUpTestDatabase } from './helpers.js'

setUpTestDatabase()

const endHold = async () => {
  const past = new Date(Date.now() - 1000)
  await Booking.updateMany({}, { holdExpiresAt: past })
  await RoomNight.updateMany({}, { expiresAt: past })
}

describe('booking a room', () => {
  it('works out the price from the room, whatever the client sends', async () => {
    const [user, room] = [await createUser(), await createRoom({ pricePerNight: 1500 })]
    await startCheckout(user, { ...stay(room, 2, 5), amount: 1, amountPaid: 1, daysOfStay: 1 })

    const booking = await Booking.findOne()
    expect(booking.amountPaid).toBe(4500)
    expect(booking.daysOfStay).toBe(3)
    expect(booking.paymentInfo.status).toBe('pending')
  })

  it('accepts only one of many simultaneous bookings for the same dates', async () => {
    const room = await createRoom()
    const users = await Promise.all(Array.from({ length: 10 }, () => createUser()))
    const results = await Promise.allSettled(users.map((user) => startCheckout(user, stay(room, 2, 5))))

    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1)
    for (const { reason } of results.filter((r) => r.status === 'rejected')) {
      expect(reason.status).toBe(409)
    }
    expect(await Booking.countDocuments()).toBe(1)
    expect(await RoomNight.countDocuments()).toBe(3)
  })

  it.each([
    ['the same dates', 10, 14],
    ['an overlap at the start', 8, 11],
    ['an overlap at the end', 13, 16],
    ['dates inside the stay', 11, 12],
    ['dates around the stay', 8, 16],
  ])('refuses %s', async (_, from, to) => {
    const room = await createRoom()
    await startCheckout(await createUser(), stay(room, 10, 14))
    await expect(startCheckout(await createUser(), stay(room, from, to))).rejects.toMatchObject({ status: 409 })
  })

  it('allows a stay that starts on the check-out day of another', async () => {
    const room = await createRoom()
    await startCheckout(await createUser(), stay(room, 10, 14))
    await startCheckout(await createUser(), stay(room, 14, 15))
    await startCheckout(await createUser(), stay(room, 8, 10))
    expect(await Booking.countDocuments()).toBe(3)
  })

  it.each([
    ['a check-in in the past', -1, 2],
    ['no nights', 3, 3],
    ['a reversed stay', 5, 3],
    ['a stay that is too long', 1, 40],
  ])('refuses %s', async (_, from, to) => {
    await expect(startCheckout(await createUser(), stay(await createRoom(), from, to))).rejects.toMatchObject({
      status: 400,
    })
  })

  it('respects bookings made before nights were recorded', async () => {
    const [user, room] = [await createUser(), await createRoom()]
    await startCheckout(user, stay(room, 2, 5))
    await finishTestCheckout((await Booking.findOne()).id, user.id, { action: 'pay' })
    await RoomNight.deleteMany({})
    await expect(startCheckout(await createUser(), stay(room, 4, 6))).rejects.toMatchObject({ status: 409 })
  })
})

describe('unpaid bookings', () => {
  it('free the dates when the hold runs out', async () => {
    const room = await createRoom()
    await startCheckout(await createUser(), stay(room, 2, 5))
    await endHold()
    expect(await getBookedNights(room._id)).toEqual([])
    await startCheckout(await createUser(), stay(room, 2, 5))
  })

  it('are replaced when the same user starts again', async () => {
    const [user, room] = [await createUser(), await createRoom()]
    await startCheckout(user, stay(room, 2, 5))
    await startCheckout(user, stay(room, 3, 4))
    expect(await getBookedNights(room._id)).toEqual([addDays(todayKey(), 3)])
  })

  it('cannot be confirmed late when somebody else has the dates', async () => {
    const room = await createRoom()
    const late = await createUser()
    await startCheckout(late, stay(room, 2, 5))
    const lateBooking = await Booking.findOne({ user: late._id })
    await endHold()
    await startCheckout(await createUser(), stay(room, 4, 6))

    expect(await confirmBooking(lateBooking, 'pay_1')).toBe(false)
    expect((await Booking.findById(lateBooking._id)).paymentInfo.status).toBe('pending')
    expect(await RoomNight.countDocuments({ booking: lateBooking._id })).toBe(0)
  })

  it('can be confirmed late when the dates are still free', async () => {
    const room = await createRoom()
    await startCheckout(await createUser(), stay(room, 2, 5))
    const booking = await Booking.findOne()
    await endHold()
    expect(await confirmBooking(booking, 'pay_1')).toBe(true)
    expect(await RoomNight.countDocuments({ expiresAt: null })).toBe(3)
  })
})

describe('test payments', () => {
  it('pay or cancel only the booking of the same user', async () => {
    const [user, other, room] = [await createUser(), await createUser(), await createRoom()]
    await startCheckout(user, stay(room, 2, 5))
    const { id } = await Booking.findOne()

    await expect(finishTestCheckout(id, other.id, { action: 'pay' })).rejects.toMatchObject({ status: 404 })
    await finishTestCheckout(id, user.id, { action: 'pay' })
    expect((await Booking.findById(id)).paymentInfo.status).toBe('paid')
    await expect(finishTestCheckout(id, user.id, { action: 'cancel' })).rejects.toMatchObject({ status: 404 })
  })
})

it('deleting a booking frees its dates', async () => {
  const [user, room] = [await createUser(), await createRoom()]
  await startCheckout(user, stay(room, 2, 5))
  const { id } = await Booking.findOne()
  await finishTestCheckout(id, user.id, { action: 'pay' })
  await deleteBooking(id)
  expect(await RoomNight.countDocuments()).toBe(0)
})

it('counts nights across a month end without the check-out day', () => {
  expect(listNights('2028-02-27', '2028-03-01')).toEqual(['2028-02-27', '2028-02-28', '2028-02-29'])
})
