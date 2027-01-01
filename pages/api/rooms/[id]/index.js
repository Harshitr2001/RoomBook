import { route, withAdmin } from '@/server/http/route.js'
import { deleteRoom, updateRoom } from '@/server/services/rooms.js'

export const config = { api: { bodyParser: { sizeLimit: '4mb' } } }

export default route({
  PUT: withAdmin(async (req, res) => {
    await updateRoom(req.query.id, req.body)
    res.status(204).end()
  }),
  DELETE: withAdmin(async (req, res) => {
    await deleteRoom(req.query.id)
    res.status(204).end()
  }),
})
