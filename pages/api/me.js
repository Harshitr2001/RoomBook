import { route, withUser } from '@/server/http/route.js'
import { updateProfile } from '@/server/services/accounts.js'

export const config = { api: { bodyParser: { sizeLimit: '3mb' } } }

export default route({
  PUT: withUser(async (req, res, user) => {
    res.status(200).json(await updateProfile(user.id, req.body))
  }),
})
