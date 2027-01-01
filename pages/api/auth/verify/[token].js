import { route } from '@/server/http/route.js'
import { verifyEmail } from '@/server/services/accounts.js'

export default route({
  async POST(req, res) {
    await verifyEmail(req.query.token)
    res.status(200).json({ message: 'Your email is confirmed. You can log in now.' })
  },
})
