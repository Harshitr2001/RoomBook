import { route } from '@/server/http/route.js'
import { registerUser } from '@/server/services/accounts.js'

export const config = { api: { bodyParser: { sizeLimit: '3mb' } } }

export default route({
  async POST(req, res) {
    await registerUser(req.body)
    res.status(201).json({ message: 'Account created. Open the link in your email to confirm it.' })
  },
})
