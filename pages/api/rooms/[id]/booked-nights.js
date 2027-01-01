import { route } from '@/server/http/route.js'
import { getBookedNights } from '@/server/services/bookings.js'
import { getRoom } from '@/server/services/rooms.js'

export default route({
  async GET(req, res) {
    const room = await getRoom(req.query.id)
    res.status(200).json(await getBookedNights(room._id))
  },
})
