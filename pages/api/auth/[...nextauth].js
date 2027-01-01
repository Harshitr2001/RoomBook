import NextAuth from 'next-auth'

import { getAuthOptions } from '@/server/auth.js'

export default function handler(req, res) {
  return NextAuth(req, res, getAuthOptions())
}
