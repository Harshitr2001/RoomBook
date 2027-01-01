import { route, withAdmin, withUser } from '@/server/http/route.js'
import { saveReview } from '@/server/services/reviews.js'
import { getRoom } from '@/server/services/rooms.js'

export default route({
  GET: withAdmin(async (req, res) => {
    const room = await getRoom(req.query.id)
    res.status(200).json(room.reviews)
  }),
  PUT: withUser(async (req, res, user) => {
    await saveReview(req.query.id, user, req.body)
    res.status(204).end()
  }),
})
