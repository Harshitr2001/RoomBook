import { route, withAdmin } from '@/server/http/route.js'
import { createRoom } from '@/server/services/rooms.js'

// Vercel refuses request bodies above 4.5 MB. The form shrinks images before sending them.
export const config = { api: { bodyParser: { sizeLimit: '4mb' } } }

export default route({
  POST: withAdmin(async (req, res, admin) => {
    const room = await createRoom(req.body, admin.id)
    res.status(201).json({ id: room.id })
  }),
})
