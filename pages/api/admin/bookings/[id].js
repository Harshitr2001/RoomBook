import { route, withAdmin } from '@/server/http/route.js'
import { deleteBooking } from '@/server/services/payments.js'

export default route({
  DELETE: withAdmin(async (req, res) => {
    await deleteBooking(req.query.id)
    res.status(204).end()
  }),
})
