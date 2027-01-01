import { buffer } from 'node:stream/consumers'

import { route } from '@/server/http/route.js'
import { handleStripeEvent } from '@/server/services/payments.js'

// Stripe signs the raw body, so it must not be parsed first.
export const config = { api: { bodyParser: false } }

export default route({
  async POST(req, res) {
    await handleStripeEvent(await buffer(req), req.headers['stripe-signature'])
    res.status(200).json({ received: true })
  },
})
