import { getCurrentUser } from '../auth.js'
import { connectDb } from '../db.js'
import { AppError } from '../errors.js'

function sendError(res, error) {
  if (error instanceof AppError) {
    res.status(error.status).json({ message: error.message })
    return
  }
  console.error(error)
  res.status(500).json({ message: 'Something went wrong. Please try again.' })
}

/** Builds an API route from one handler per HTTP method, with shared error handling. */
export function route(handlers) {
  return async function apiRoute(req, res) {
    try {
      const handler = Object.hasOwn(handlers, req.method) ? handlers[req.method] : null
      if (!handler) {
        res.setHeader('Allow', Object.keys(handlers))
        throw new AppError('Method not allowed', 405)
      }
      await connectDb()
      await handler(req, res)
    } catch (error) {
      sendError(res, error)
    }
  }
}

/** Runs the handler only for a logged-in user and passes that user to it. */
export const withUser = (handler) => async (req, res) => {
  const user = await getCurrentUser(req, res)
  if (!user) throw new AppError('Please log in first', 401)
  return handler(req, res, user)
}

/** Runs the handler only for an admin. */
export const withAdmin = (handler) =>
  withUser((req, res, user) => {
    if (user.role !== 'admin') throw new AppError('Only admins can do this', 403)
    return handler(req, res, user)
  })
