import { route, withAdmin } from '@/server/http/route.js'
import { listUsers } from '@/server/services/users.js'

export default route({
  GET: withAdmin(async (req, res) => {
    res.status(200).json(await listUsers())
  }),
})
