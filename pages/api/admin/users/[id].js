import { route, withAdmin } from '@/server/http/route.js'
import { deleteUser, updateUser } from '@/server/services/users.js'

export default route({
  PUT: withAdmin(async (req, res, admin) => {
    await updateUser(req.query.id, req.body, admin)
    res.status(204).end()
  }),
  DELETE: withAdmin(async (req, res, admin) => {
    await deleteUser(req.query.id, admin)
    res.status(204).end()
  }),
})
