import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../server/email.js', () => ({ sendEmail: vi.fn() }))

const { sendEmail } = await import('../server/email.js')
const { getAuthOptions } = await import('../server/auth.js')
const { default: User } = await import('../server/models/user.js')
const { logIn, registerUser, requestPasswordReset, resetPassword, updateProfile, verifyEmail } = await import(
  '../server/services/accounts.js'
)
const { PASSWORD, createUser, setUpTestDatabase } = await import('./helpers.js')

setUpTestDatabase()
beforeEach(() => {
  vi.clearAllMocks()
})

const lastLinkToken = () => sendEmail.mock.lastCall[0].text.match(/[a-f0-9]{40}/)[0]

const sessionFor = (user, loginAt) =>
  getAuthOptions().callbacks.session({ session: { expires: '' }, token: { id: user.id, loginAt } })

describe('registration', () => {
  const details = { name: 'New User', email: 'New@Example.com', password: 'a-good-password' }

  it('needs a confirmed email before login, and never grants the admin role', async () => {
    await registerUser({ ...details, role: 'admin', verified: true })
    await expect(logIn(details)).rejects.toMatchObject({ status: 403 })

    await verifyEmail(lastLinkToken())
    const user = await logIn(details)
    expect(user.role).toBe('user')
    await expect(verifyEmail(lastLinkToken())).rejects.toMatchObject({ status: 400 })
  })

  it('stores only a hash of the link, and the link expires', async () => {
    await registerUser(details)
    const user = await User.findOne().select('+verifyUserToken')
    expect(user.verifyUserToken).not.toBe(lastLinkToken())

    await User.updateOne({}, { verifyUserExpire: new Date(Date.now() - 1000) })
    await expect(verifyEmail(lastLinkToken())).rejects.toMatchObject({ status: 400 })
  })

  it('refuses an email that is already used, ignoring capital letters', async () => {
    await createUser({ email: 'NEW@example.com' })
    await expect(registerUser(details)).rejects.toMatchObject({ status: 409 })
  })
})

describe('login', () => {
  it('gives the same answer for a wrong password and an unknown email', async () => {
    const user = await createUser()
    const wrong = { status: 401, message: 'Invalid email or password' }
    await expect(logIn({ email: user.email, password: 'wrong' })).rejects.toMatchObject(wrong)
    await expect(logIn({ email: 'nobody@example.com', password: PASSWORD })).rejects.toMatchObject(wrong)
  })

  it('refuses query objects instead of text', async () => {
    await createUser()
    await expect(logIn({ email: { $ne: null }, password: PASSWORD })).rejects.toMatchObject({ status: 400 })
  })
})

describe('session', () => {
  it('follows the database and holds no secrets', async () => {
    const user = await createUser()
    expect(Object.keys((await sessionFor(user, Date.now())).user)).toEqual(['id', 'name', 'email', 'role', 'avatar'])

    await User.updateOne({ _id: user._id }, { role: 'admin' })
    expect((await sessionFor(user, Date.now())).user.role).toBe('admin')
    await User.deleteOne({ _id: user._id })
    expect((await sessionFor(user, Date.now())).user).toBeNull()
  })
})

describe('password reset', () => {
  it('works once, and ends older sessions', async () => {
    const user = await createUser()
    const loginAt = Date.now() - 1000
    await requestPasswordReset({ email: user.email })
    const token = lastLinkToken()
    const passwords = { password: 'another-password', confirmPassword: 'another-password' }

    await resetPassword(token, passwords)
    await logIn({ email: user.email, password: 'another-password' })
    expect((await sessionFor(user, loginAt)).user).toBeNull()
    await expect(resetPassword(token, passwords)).rejects.toMatchObject({ status: 400 })
  })

  it('does not reveal that an email is unknown', async () => {
    await expect(requestPasswordReset({ email: 'nobody@example.com' })).resolves.toBeUndefined()
    expect(sendEmail).not.toHaveBeenCalled()
  })
})

describe('profile', () => {
  it('asks for the current password before changing the password or email', async () => {
    const user = await createUser()
    const input = { name: user.name, email: user.email }
    for (const change of [{ newPassword: 'another-password' }, { email: 'next@example.com' }]) {
      await expect(updateProfile(user.id, { ...input, ...change })).rejects.toMatchObject({ status: 400 })
    }
  })

  it('uses a new email only after it is confirmed', async () => {
    const user = await createUser()
    await updateProfile(user.id, { name: user.name, email: 'next@example.com', currentPassword: PASSWORD })
    expect((await User.findById(user.id)).email).toBe(user.email)
    await verifyEmail(lastLinkToken())
    expect((await User.findById(user.id)).email).toBe('next@example.com')
  })
})
