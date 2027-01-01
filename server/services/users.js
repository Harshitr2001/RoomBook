import { AppError } from '../errors.js'
import { deleteImages } from '../images.js'
import User from '../models/user.js'
import { schemas, validate, validateId } from '../validation.js'
import { hasUpcomingBookings } from './bookings.js'

export const listUsers = () => User.find().sort({ createdAt: -1 }).lean()

export async function getUser(id) {
  const user = await User.findById(validateId(id))
  if (!user) throw new AppError('User not found', 404)
  return user
}

export async function updateUser(id, input, admin) {
  const user = await getUser(id)
  const data = validate(schemas.adminUser, input)
  if (user.id === admin.id && data.role !== 'admin') {
    throw new AppError('You cannot remove your own admin role')
  }
  const emailOwner = await User.findByEmail(data.email)
  if (emailOwner && emailOwner.id !== user.id) {
    throw new AppError('This email is already registered', 409)
  }
  await user.set(data).save()
}

export async function deleteUser(id, admin) {
  const user = await getUser(id)
  if (user.id === admin.id) throw new AppError('You cannot delete your own account')
  if (await hasUpcomingBookings({ user: user._id })) {
    throw new AppError('This user has upcoming bookings. Delete those first.', 409)
  }
  await user.deleteOne()
  await deleteImages([user.avatar])
}
