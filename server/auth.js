import { getServerSession } from 'next-auth/next'
import CredentialsProvider from 'next-auth/providers/credentials'

import { connectDb } from './db.js'
import { getEnv } from './env.js'
import User from './models/user.js'
import { logIn } from './services/accounts.js'

const SESSION_SECONDS = 7 * 24 * 60 * 60

// next-auth is published as CommonJS, so the import shape depends on the loader.
const Credentials = CredentialsProvider.default ?? CredentialsProvider

export function getAuthOptions() {
  return {
    secret: getEnv().NEXTAUTH_SECRET,
    session: { strategy: 'jwt', maxAge: SESSION_SECONDS },
    pages: { signIn: '/login' },
    providers: [
      Credentials({
        name: 'Email and password',
        credentials: { email: { type: 'email' }, password: { type: 'password' } },
        async authorize(credentials) {
          await connectDb()
          const user = await logIn(credentials)
          return { id: user.id }
        },
      }),
    ],
    callbacks: {
      jwt({ token, user }) {
        return user ? { id: user.id, loginAt: Date.now() } : token
      },
      // The user is read again each time, so a changed role, a deleted account or a
      // new password takes effect at once instead of when the token expires.
      async session({ session, token }) {
        await connectDb()
        const user = await User.findById(token.id).lean()
        const isValid = user && !(user.passwordChangedAt > token.loginAt)
        return {
          expires: session.expires,
          user: isValid
            ? {
                id: String(user._id),
                name: user.name,
                email: user.email,
                role: user.role,
                avatar: user.avatar?.url ?? null,
              }
            : null,
        }
      },
    },
  }
}

export async function getCurrentUser(req, res) {
  const session = await getServerSession(req, res, getAuthOptions())
  return session?.user ?? null
}
