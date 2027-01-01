import { getCurrentUser } from '../auth.js'
import { connectDb } from '../db.js'
import { AppError } from '../errors.js'

/** Mongoose documents contain ObjectIds and Dates, which page props cannot hold. */
export const toProps = (value) => JSON.parse(JSON.stringify(value))

/** getServerSideProps for pages that need a login, and optionally the admin role. */
export function protectedPage({ admin = false, getProps } = {}) {
  return async function getServerSideProps(context) {
    const user = await getCurrentUser(context.req, context.res)
    if (!user) {
      const next = encodeURIComponent(context.resolvedUrl)
      return { redirect: { destination: `/login?next=${next}`, permanent: false } }
    }
    if (admin && user.role !== 'admin') {
      return { redirect: { destination: '/', permanent: false } }
    }
    await connectDb()
    try {
      return { props: toProps(getProps ? await getProps(context, user) : {}) }
    } catch (error) {
      if (error instanceof AppError && error.status === 404) return { notFound: true }
      throw error
    }
  }
}

/** getServerSideProps for the login and register pages. */
export async function guestPage({ req, res }) {
  const user = await getCurrentUser(req, res)
  return user ? { redirect: { destination: '/', permanent: false } } : { props: {} }
}
