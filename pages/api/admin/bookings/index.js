import { route, withAdmin } from '@/server/http/route.js'
import { listBookings } from '@/server/services/bookings.js'

export default route({
  GET: withAdmin(async (req, res) => {
    res.status(200).json(await listBookings())
  }),
})
