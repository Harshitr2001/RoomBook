import { route, withUser } from '@/server/http/route.js'
import { startCheckout } from '@/server/services/payments.js'

export default route({
  POST: withUser(async (req, res, user) => {
    res.status(201).json({ url: await startCheckout(user, req.body) })
  }),
})
