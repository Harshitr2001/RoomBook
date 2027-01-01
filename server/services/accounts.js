import crypto from 'node:crypto'

import { getEnv } from '../env.js'
import { sendEmail } from '../email.js'
import { AppError } from '../errors.js'
import { deleteImages, saveImage } from '../images.js'
import User from '../models/user.js'
import { schemas, validate } from '../validation.js'

const VERIFY_LINK_MS = 24 * 60 * 60 * 1000
const RESET_LINK_MS = 30 * 60 * 1000

// Only the hash is stored, so a leaked database does not contain usable links.
const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex')
const createToken = () => crypto.randomBytes(20).toString('hex')

// Links use the configured address. The Host header can be faked by the sender.
const appLink = (path) => new URL(path, getEnv().NEXTAUTH_URL).toString()

async function assertEmailFree(email, userId) {
  const owner = await User.findByEmail(email)
  if (owner && owner.id !== userId) throw new AppError('This email is already registered', 409)
}

async function sendVerificationEmail(user, address) {
  const token = createToken()
  user.verifyUserToken = hashToken(token)
  user.verifyUserExpire = new Date(Date.now() + VERIFY_LINK_MS)
  await user.save()
  await sendEmail({
    to: address,
    subject: 'Room Book: confirm your email',
    text: `Open this link within 24 hours to confirm your email:\n\n${appLink(`/auth/verify/${token}`)}`,
  })
}

export async function registerUser(input) {
  const { avatar, ...details } = validate(schemas.register, input)
  await assertEmailFree(details.email)

  const user = new User(details)
  if (avatar) user.avatar = await saveImage(avatar, 'avatars')
  try {
    await sendVerificationEmail(user, user.email)
  } catch (error) {
    await User.deleteOne({ _id: user._id })
    await deleteImages([user.avatar])
    if (error.code === 11000) throw new AppError('This email is already registered', 409)
    throw error
  }
}

export async function verifyEmail(input) {
  const token = validate(schemas.token, input)
  const user = await User.findOne({
    verifyUserToken: hashToken(token),
    verifyUserExpire: { $gt: new Date() },
  }).select('+pendingEmail')
  if (!user) throw new AppError('This link is invalid or has expired', 400)

  if (user.pendingEmail) {
    await assertEmailFree(user.pendingEmail, user.id)
    user.email = user.pendingEmail
    user.pendingEmail = undefined
  }
  user.verified = true
  user.verifyUserToken = undefined
  user.verifyUserExpire = undefined
  await user.save()
}

export async function logIn(input) {
  const { email, password } = validate(schemas.credentials, input)
  const user = await User.findByEmail(email).select('+password')
  if (!user || !(await user.comparePassword(password))) {
    throw new AppError('Invalid email or password', 401)
  }
  if (!user.verified) {
    await sendVerificationEmail(user, user.email)
    throw new AppError('Please confirm your email first. We have sent you a new link.', 403)
  }
  return user
}

/** Updates the profile. Returns what the user has to do next, if anything. */
export async function updateProfile(userId, input) {
  const data = validate(schemas.profile, input)
  const user = await User.findById(userId).select('+password')
  const changesEmail = data.email !== user.email.toLowerCase()

  if (changesEmail || data.newPassword) {
    if (!(await user.comparePassword(data.currentPassword ?? ''))) {
      throw new AppError('Your current password is not correct')
    }
  }
  if (changesEmail) await assertEmailFree(data.email, user.id)

  user.name = data.name
  if (data.newPassword) user.password = data.newPassword

  const oldAvatar = { public_id: user.avatar?.public_id }
  if (data.avatar) user.avatar = await saveImage(data.avatar, 'avatars')

  if (changesEmail) {
    user.pendingEmail = data.email
    await sendVerificationEmail(user, data.email)
  } else {
    await user.save()
  }
  if (data.avatar) await deleteImages([oldAvatar])

  return { emailPending: changesEmail, passwordChanged: Boolean(data.newPassword) }
}

/** Always succeeds, so the form cannot be used to find out who has an account. */
export async function requestPasswordReset(input) {
  const { email } = validate(schemas.forgotPassword, input)
  const user = await User.findByEmail(email)
  if (!user) return

  const token = createToken()
  user.resetPasswordToken = hashToken(token)
  user.resetPasswordExpire = new Date(Date.now() + RESET_LINK_MS)
  await user.save()
  await sendEmail({
    to: user.email,
    subject: 'Room Book: reset your password',
    text:
      `Open this link within 30 minutes to choose a new password:\n\n${appLink(`/password/reset/${token}`)}\n\n` +
      'If you did not ask for this, you can ignore this email.',
  })
}

export async function resetPassword(tokenInput, input) {
  const token = validate(schemas.token, tokenInput)
  const { password } = validate(schemas.resetPassword, input)
  const user = await User.findOne({
    resetPasswordToken: hashToken(token),
    resetPasswordExpire: { $gt: new Date() },
  })
  if (!user) throw new AppError('This link is invalid or has expired')

  user.password = password
  user.resetPasswordToken = undefined
  user.resetPasswordExpire = undefined
  await user.save()
}
