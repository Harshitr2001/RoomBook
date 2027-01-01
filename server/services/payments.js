import Stripe from 'stripe'

import { getEnv } from '../env.js'
import { AppError } from '../errors.js'
import Booking from '../models/booking.js'
import { schemas, validate } from '../validation.js'
import { confirmBooking, getBooking, holdRoom, releaseHold, removeBooking } from './bookings.js'
import { getRoom } from './rooms.js'

const CURRENCY = 'inr'
const CHECKOUT_SECONDS = 30 * 60

let stripe

/** The Stripe client, or null when the app runs locally without Stripe keys. */
function getStripe() {
  const env = getEnv()
  if (!env.enabled.stripe) return null
  stripe ??= new Stripe(env.STRIPE_SECRET_KEY)
  return stripe
}

const toPaise = (rupees) => Math.round(rupees * 100)

const appLink = (path) => new URL(path, getEnv().NEXTAUTH_URL).toString()

async function createCheckoutPage(booking, room, user) {
  const client = getStripe()
  if (!client) return { url: `/checkout/test/${booking.id}` }

  const images = room.images.map((image) => image.url).filter((url) => url.startsWith('https://'))
  const session = await client.checkout.sessions.create({
    mode: 'payment',
    payment_method_types: ['card'],
    customer_email: user.email,
    // A minute of margin, because Stripe refuses anything under 30 minutes.
    expires_at: Math.floor(Date.now() / 1000) + CHECKOUT_SECONDS + 60,
    metadata: { bookingId: booking.id },
    success_url: appLink(`/bookings/${booking.id}`),
    cancel_url: appLink(`/room/${room.id}`),
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: CURRENCY,
          unit_amount: toPaise(booking.amountPaid),
          product_data: { name: room.name, images: images.slice(0, 1) },
        },
      },
    ],
  })
  return { url: session.url, sessionId: session.id }
}

/** Closes the Stripe page of an unpaid booking, so it cannot be paid any more. */
async function closeCheckoutPage(booking) {
  const sessionId = booking.paymentInfo.id
  const client = getStripe()
  if (!client || !sessionId || booking.holdExpiresAt < new Date()) return
  try {
    await client.checkout.sessions.expire(sessionId)
  } catch (error) {
    const session = await client.checkout.sessions.retrieve(sessionId)
    if (session.status === 'expired') return
    if (session.status === 'complete') {
      throw new AppError('The payment for this booking is being processed. Please wait a moment.', 409)
    }
    throw error
  }
}

/** Holds the room and returns the address of the page where the user pays. */
export async function startCheckout(user, input) {
  const { roomId, checkIn, checkOut } = validate(schemas.checkout, input)
  const room = await getRoom(roomId)

  // One unpaid booking per user: nobody can block rooms by starting many checkouts,
  // and going back to change the dates works.
  const unpaid = await Booking.find({ user: user.id, 'paymentInfo.status': 'pending' })
  for (const booking of unpaid) {
    await closeCheckoutPage(booking)
    await releaseHold(booking._id)
  }

  const booking = await holdRoom({ room, userId: user.id, checkIn, checkOut })
  try {
    const { url, sessionId } = await createCheckoutPage(booking, room, user)
    if (sessionId) {
      booking.paymentInfo.id = sessionId
      await booking.save()
    }
    return url
  } catch (error) {
    await releaseHold(booking._id)
    throw error
  }
}

async function handlePaidSession(session) {
  const { bookingId } = session.metadata
  const booking = await Booking.findById(bookingId)
  if (booking && booking.paymentInfo.status !== 'pending') return

  const isExpectedAmount =
    booking && session.amount_total === toPaise(booking.amountPaid) && session.currency === CURRENCY
  if (isExpectedAmount && (await confirmBooking(booking, session.payment_intent))) return

  console.error(`Refunding payment ${session.payment_intent}: booking ${bookingId} cannot be confirmed`)
  await getStripe().refunds.create(
    { payment_intent: session.payment_intent },
    { idempotencyKey: `refund-${session.payment_intent}` },
  )
  if (booking) await releaseHold(booking._id)
}

/** Handles a Stripe webhook. This is the only place where a Stripe booking becomes paid. */
export async function handleStripeEvent(rawBody, signature) {
  const client = getStripe()
  if (!client) throw new AppError('Stripe is not configured', 503)

  let event
  try {
    event = client.webhooks.constructEvent(rawBody, signature, getEnv().STRIPE_WEBHOOK_SECRET)
  } catch {
    throw new AppError('Invalid webhook signature', 400)
  }

  const session = event.data.object
  // Ignore sessions that other apps on the same Stripe account created.
  if (!session.metadata?.bookingId) return

  if (event.type === 'checkout.session.completed' && session.payment_status === 'paid') {
    await handlePaidSession(session)
  } else if (event.type === 'checkout.session.expired') {
    await releaseHold(session.metadata.bookingId)
  }
}

/** Test payments need no Stripe keys, and production cannot start without them. */
export function isTestPaymentEnabled() {
  const env = getEnv()
  return !env.isProduction && !env.enabled.stripe
}

/** An unpaid booking of this user that can be paid with a test payment. */
export async function getTestCheckout(bookingId, userId) {
  if (!isTestPaymentEnabled()) throw new AppError('Not found', 404)
  const booking = await getBooking(bookingId)
  if (!booking.user.equals(userId) || booking.paymentInfo.status !== 'pending') {
    throw new AppError('Booking not found', 404)
  }
  return booking
}

export async function finishTestCheckout(bookingId, userId, input) {
  const booking = await getTestCheckout(bookingId, userId)
  const { action } = validate(schemas.testPayment, input)

  if (action === 'cancel') {
    await releaseHold(booking._id)
  } else if (!(await confirmBooking(booking, `test_${booking.id}`))) {
    await releaseHold(booking._id)
    throw new AppError('The hold ran out and the dates were taken. Nothing was charged.', 409)
  }
}

export async function deleteBooking(id) {
  const booking = await getBooking(id)
  if (booking.paymentInfo.status === 'pending') await closeCheckoutPage(booking)
  await removeBooking(booking)
}
