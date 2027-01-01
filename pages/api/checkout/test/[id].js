import { route, withUser } from '@/server/http/route.js'
import { finishTestCheckout } from '@/server/services/payments.js'

/** Local stand-in for Stripe. It answers 404 in production and when Stripe is configured. */
export default route({
  POST: withUser(async (req, res, user) => {
    await finishTestCheckout(req.query.id, user.id, req.body)
    res.status(204).end()
  }),
})
