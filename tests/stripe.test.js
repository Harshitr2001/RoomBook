import Stripe from 'stripe'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const calls = vi.hoisted(() => {
  process.env.STRIPE_SECRET_KEY = 'sk_test_not_a_real_key'
  process.env.STRIPE_WEBHOOK_SECRET = 'whsec_not_a_real_secret'
  return { createSession: vi.fn(), expireSession: vi.fn(), retrieveSession: vi.fn(), refund: vi.fn() }
})

// Calls to Stripe's servers are replaced. Signature checks use the real library.
vi.mock('stripe', async (importOriginal) => {
  const { default: RealStripe } = await importOriginal()
  function FakeStripe(key) {
    const client = new RealStripe(key)
    client.checkout.sessions.create = calls.createSession
    client.checkout.sessions.expire = calls.expireSession
    client.checkout.sessions.retrieve = calls.retrieveSession
    client.refunds.create = calls.refund
    return client
  }
  FakeStripe.webhooks = new RealStripe('sk_test_not_a_real_key').webhooks
  return { default: FakeStripe }
})

const { default: Booking } = await import('../server/models/booking.js')
const { default: RoomNight } = await import('../server/models/roomNight.js')
const { handleStripeEvent, isTestPaymentEnabled, startCheckout } = await import('../server/services/payments.js')
const { createRoom, createUser, stay, setUpTestDatabase } = await import('./helpers.js')

setUpTestDatabase()

beforeEach(() => {
  vi.resetAllMocks()
  vi.spyOn(console, 'error').mockImplementation(() => {})
  calls.createSession.mockResolvedValue({ id: 'cs_1', url: 'https://checkout.stripe.com/pay/cs_1' })
})

function sendEvent(type, session, secret = process.env.STRIPE_WEBHOOK_SECRET) {
  const payload = JSON.stringify({ id: 'evt_1', object: 'event', type, data: { object: session } })
  const signature = Stripe.webhooks.generateTestHeaderString({ payload, secret })
  return handleStripeEvent(Buffer.from(payload), signature)
}

const paidSession = (booking, fields) => ({
  id: 'cs_1',
  payment_status: 'paid',
  payment_intent: 'pi_1',
  amount_total: 300000,
  currency: 'inr',
  metadata: { bookingId: booking.id },
  ...fields,
})

async function bookThreeNights() {
  const [user, room] = [await createUser(), await createRoom()]
  const url = await startCheckout(user, stay(room, 2, 5))
  return { user, room, url, booking: await Booking.findOne({ user: user._id }) }
}

describe('Stripe checkout', () => {
  it('asks Stripe for the price worked out on the server', async () => {
    const { url, booking } = await bookThreeNights()
    expect(url).toBe('https://checkout.stripe.com/pay/cs_1')
    const [session] = calls.createSession.mock.calls[0]
    expect(session.line_items[0].price_data).toMatchObject({ currency: 'inr', unit_amount: 300000 })
    expect(session.metadata.bookingId).toBe(booking.id)
    expect(isTestPaymentEnabled()).toBe(false)
  })

  it('frees the dates when Stripe cannot be reached', async () => {
    calls.createSession.mockRejectedValue(new Error('offline'))
    await expect(bookThreeNights()).rejects.toThrow('offline')
    expect(await Booking.countDocuments()).toBe(0)
    expect(await RoomNight.countDocuments()).toBe(0)
  })

  it('does not drop an earlier booking whose payment is being processed', async () => {
    const { user, room, booking } = await bookThreeNights()
    calls.expireSession.mockRejectedValue(new Error('already complete'))
    calls.retrieveSession.mockResolvedValue({ status: 'complete' })
    await expect(startCheckout(user, stay(room, 7, 8))).rejects.toMatchObject({ status: 409 })
    expect(await Booking.exists({ _id: booking._id })).toBeTruthy()
  })
})

describe('Stripe webhook', () => {
  it('confirms the booking, and stays correct when Stripe sends the event twice', async () => {
    const { booking } = await bookThreeNights()
    await sendEvent('checkout.session.completed', paidSession(booking))
    await sendEvent('checkout.session.completed', paidSession(booking))

    const saved = await Booking.findById(booking._id).lean()
    expect(saved.paymentInfo).toMatchObject({ id: 'pi_1', status: 'paid' })
    expect(saved.holdExpiresAt).toBeUndefined()
    expect(calls.refund).not.toHaveBeenCalled()
  })

  it('refuses an event with a wrong signature', async () => {
    const { booking } = await bookThreeNights()
    await expect(
      sendEvent('checkout.session.completed', paidSession(booking), 'whsec_wrong'),
    ).rejects.toMatchObject({ status: 400 })
    expect((await Booking.findById(booking._id)).paymentInfo.status).toBe('pending')
  })

  it('refunds a payment with an unexpected amount', async () => {
    const { booking } = await bookThreeNights()
    await sendEvent('checkout.session.completed', paidSession(booking, { amount_total: 100 }))
    expect(calls.refund).toHaveBeenCalledOnce()
    expect(await Booking.countDocuments()).toBe(0)
  })

  it('refunds a late payment when the dates went to somebody else', async () => {
    const { booking, room } = await bookThreeNights()
    const past = new Date(Date.now() - 1000)
    await Booking.updateMany({}, { holdExpiresAt: past })
    await RoomNight.updateMany({}, { expiresAt: past })
    await startCheckout(await createUser(), stay(room, 2, 5))

    await sendEvent('checkout.session.completed', paidSession(booking))
    expect(calls.refund.mock.calls[0][0]).toEqual({ payment_intent: 'pi_1' })
    expect(await RoomNight.countDocuments()).toBe(3)
  })

  it('frees the dates when the checkout page expires, but never a paid booking', async () => {
    const { booking } = await bookThreeNights()
    await sendEvent('checkout.session.completed', paidSession(booking))
    await sendEvent('checkout.session.expired', paidSession(booking))
    expect(await Booking.countDocuments()).toBe(1)

    const second = await bookThreeNights()
    await sendEvent('checkout.session.expired', paidSession(second.booking))
    expect(await Booking.countDocuments()).toBe(1)
  })
})
