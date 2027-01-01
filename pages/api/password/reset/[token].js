import { route } from '@/server/http/route.js'
import { resetPassword } from '@/server/services/accounts.js'

export default route({
  async PUT(req, res) {
    await resetPassword(req.query.token, req.body)
    res.status(200).json({ message: 'Your password is changed. You can log in now.' })
  },
})
