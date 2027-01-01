import { route, withUser } from '@/server/http/route.js'
import { listUserBookings } from '@/server/services/bookings.js'

export default route({
  GET: withUser(async (req, res, user) => {
    res.status(200).json(await listUserBookings(user.id))
  }),
})
