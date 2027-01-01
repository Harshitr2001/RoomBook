import { route } from '@/server/http/route.js'
import { requestPasswordReset } from '@/server/services/accounts.js'

export default route({
  async POST(req, res) {
    await requestPasswordReset(req.body)
    res.status(200).json({ message: 'If this email has an account, we have sent it a reset link.' })
  },
})
