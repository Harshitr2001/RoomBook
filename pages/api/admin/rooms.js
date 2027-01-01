import { route, withAdmin } from '@/server/http/route.js'
import { listRooms } from '@/server/services/rooms.js'

export default route({
  GET: withAdmin(async (req, res) => {
    res.status(200).json(await listRooms())
  }),
})
