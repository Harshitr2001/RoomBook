import { route, withAdmin } from '@/server/http/route.js'
import { deleteReview } from '@/server/services/reviews.js'

export default route({
  DELETE: withAdmin(async (req, res) => {
    await deleteReview(req.query.id, req.query.reviewId)
    res.status(204).end()
  }),
})
