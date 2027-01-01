import { countNights, fromDateKey, listNights, toDateKey, todayKey } from '../../lib/dates.js'
import { AppError } from '../errors.js'
import Booking from '../models/booking.js'
import RoomNight from '../models/roomNight.js'
import { validateId } from '../validation.js'

// Longer than the 30 minutes a Stripe checkout page stays open, so a room is not
// given away while somebody can still pay for it.
const HOLD_MS = 35 * 60 * 1000

const DUPLICATE_KEY = 11000
const ROOM_SUMMARY = 'name pricePerNight images address'
const USER_SUMMARY = 'name email'

const datesTaken = () => new AppError('These dates were just booked. Please choose other dates.', 409)

/**
 * Takes every night of the stay for this booking and returns whether it worked.
 * A night that belongs to another booking hits the unique index, and then the
 * nights taken so far are given back.
 */
async function takeNights(booking, expiresAt) {
  const room = booking.room
  const nights = listNights(toDateKey(booking.checkInDate), toDateKey(booking.checkOutDate))

  await RoomNight.init()
  await RoomNight.deleteMany({ room, night: { $in: nights }, expiresAt: { $lte: new Date() } })
  try {
    await RoomNight.bulkWrite(
      nights.map((night) => ({
        updateOne: {
          filter: { room, night, booking: booking._id },
          update: { $set: { expiresAt } },
          upsert: true,
        },
      })),
    )
    return true
  } catch (error) {
    await RoomNight.deleteMany({ booking: booking._id })
    if (error.code === DUPLICATE_KEY) return false
    throw error
  }
}

/** The nights of a room that can no longer be booked, as date keys. */
export async function getBookedNights(roomId) {
  const bookings = await Booking.find({
    room: roomId,
    checkOutDate: { $gt: fromDateKey(todayKey()) },
    ...Booking.activeFilter(),
  }).lean()
  return bookings.flatMap((b) => listNights(toDateKey(b.checkInDate), toDateKey(b.checkOutDate)))
}

/** Reserves the stay for a limited time while the user pays. The price comes from the room. */
export async function holdRoom({ room, userId, checkIn, checkOut }) {
  const bookedNights = new Set(await getBookedNights(room._id))
  if (listNights(checkIn, checkOut).some((night) => bookedNights.has(night))) throw datesTaken()

  const nightCount = countNights(checkIn, checkOut)
  const booking = new Booking({
    room: room._id,
    user: userId,
    checkInDate: fromDateKey(checkIn),
    checkOutDate: fromDateKey(checkOut),
    daysOfStay: nightCount,
    amountPaid: room.pricePerNight * nightCount,
    paymentInfo: { status: 'pending' },
    holdExpiresAt: new Date(Date.now() + HOLD_MS),
  })
  if (!(await takeNights(booking, booking.holdExpiresAt))) throw datesTaken()

  try {
    return await booking.save()
  } catch (error) {
    await RoomNight.deleteMany({ booking: booking._id })
    throw error
  }
}

/**
 * Turns a held booking into a paid one. Returns false when the hold ran out and
 * somebody else has taken the dates, so the caller must give the money back.
 * Safe to call again for the same payment.
 */
export async function confirmBooking(booking, paymentId) {
  if (!(await takeNights(booking, null))) return false
  const { matchedCount } = await Booking.updateOne(
    { _id: booking._id, 'paymentInfo.status': 'pending' },
    {
      $set: { paymentInfo: { id: paymentId, status: 'paid' }, paidAt: new Date() },
      $unset: { holdExpiresAt: 1 },
    },
  )
  if (matchedCount > 0 || (await Booking.exists({ _id: booking._id }))) return true

  // The booking was cancelled at the same moment.
  await RoomNight.deleteMany({ booking: booking._id })
  return false
}

/** Frees the dates of a booking that was not paid. A paid booking is left alone. */
export async function releaseHold(bookingId) {
  const { deletedCount } = await Booking.deleteOne({
    _id: bookingId,
    'paymentInfo.status': 'pending',
  })
  if (deletedCount > 0) await RoomNight.deleteMany({ booking: bookingId })
}

export async function removeBooking(booking) {
  await booking.deleteOne()
  await RoomNight.deleteMany({ booking: booking._id })
}

const findBookings = (filter) =>
  Booking.find({ ...filter, ...Booking.activeFilter() })
    .sort({ createdAt: -1 })
    .populate('room', ROOM_SUMMARY)
    .populate('user', USER_SUMMARY)
    .lean()

export const listBookings = () => findBookings({})

export const listUserBookings = (userId) => findBookings({ user: userId })

export async function getBooking(id) {
  const booking = await Booking.findById(validateId(id))
  if (!booking) throw new AppError('Booking not found', 404)
  return booking
}

/** A booking for its details page. Only its owner and admins may see it. */
export async function getBookingFor(id, viewer) {
  const booking = await getBooking(id)
  if (viewer.role !== 'admin' && !booking.user.equals(viewer.id)) {
    throw new AppError('Booking not found', 404)
  }
  return booking.populate([
    { path: 'room', select: ROOM_SUMMARY },
    { path: 'user', select: USER_SUMMARY },
  ])
}

export const hasPaidBooking = async (roomId, userId) =>
  Boolean(await Booking.exists({ room: roomId, user: userId, 'paymentInfo.status': { $ne: 'pending' } }))

export const hasUpcomingBookings = async (filter) =>
  Boolean(
    await Booking.exists({
      ...filter,
      checkOutDate: { $gt: new Date() },
      ...Booking.activeFilter(),
    }),
  )
