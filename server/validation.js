import mongoose from 'mongoose'
import { z } from 'zod'

import {
  BOOKING_WINDOW_DAYS,
  MAX_BEDS,
  MAX_GUESTS,
  MAX_NIGHTS,
  MAX_ROOM_IMAGES,
  MIN_PASSWORD_LENGTH,
  ROOM_CATEGORIES,
} from '../lib/rules.js'
import { addDays, countNights, todayKey } from '../lib/dates.js'
import { AppError } from './errors.js'

const objectId = z.string().refine((id) => mongoose.isObjectIdOrHexString(id), 'Invalid ID')
const name = z.string().trim().min(1, 'Please enter a name').max(50, 'Name is too long')
const email = z.string().trim().toLowerCase().pipe(z.email('Please enter a valid email address'))
const newPassword = z
  .string()
  .min(MIN_PASSWORD_LENGTH, `Password must have at least ${MIN_PASSWORD_LENGTH} characters`)
  .max(72, 'Password is too long')
const token = z.string().regex(/^[a-f0-9]{40}$/, 'This link is invalid or has expired')
const imageData = z.string().startsWith('data:image/', 'Please choose an image file')
const wholeNumber = (label, max) =>
  z.coerce.number(`${label} must be a number`).int(`${label} must be a whole number`).min(1, `${label} must be at least 1`).max(max, `${label} is too high`)

const roomFields = z.object({
  name: z.string().trim().min(1, 'Please enter a room name').max(100, 'Room name is too long'),
  pricePerNight: wholeNumber('Price', 100000),
  description: z.string().trim().min(1, 'Please enter a description').max(5000, 'Description is too long'),
  address: z.string().trim().min(1, 'Please enter an address').max(300, 'Address is too long'),
  guestCapacity: wholeNumber('Guest capacity', MAX_GUESTS),
  numOfBeds: wholeNumber('Number of beds', MAX_BEDS),
  category: z.enum(ROOM_CATEGORIES, 'Please choose a category'),
  internet: z.boolean().default(false),
  meal: z.boolean().default(false),
  AC: z.boolean().default(false),
  roomCleaning: z.boolean().default(false),
})
const roomImages = z
  .array(imageData)
  .min(1, 'Please add at least one image')
  .max(MAX_ROOM_IMAGES, `You can add up to ${MAX_ROOM_IMAGES} images`)

export const schemas = {
  objectId,
  token,
  register: z.object({ name, email, password: newPassword, avatar: imageData.optional() }),
  credentials: z.object({ email, password: z.string().min(1).max(200) }),
  profile: z.object({
    name,
    email,
    newPassword: newPassword.optional(),
    currentPassword: z.string().max(200).optional(),
    avatar: imageData.optional(),
  }),
  forgotPassword: z.object({ email }),
  resetPassword: z
    .object({ password: newPassword, confirmPassword: z.string() })
    .refine((data) => data.password === data.confirmPassword, 'The passwords do not match'),
  adminUser: z.object({ name, email, role: z.enum(['user', 'admin']) }),
  newRoom: roomFields.extend({ images: roomImages }),
  updateRoom: roomFields.extend({ images: roomImages.optional() }),
  review: z.object({
    rating: wholeNumber('Rating', 5),
    comment: z.string().trim().min(1, 'Please write a comment').max(1000, 'Comment is too long'),
  }),
  checkout: z
    .object({ roomId: objectId, checkIn: z.iso.date(), checkOut: z.iso.date() })
    .refine((stay) => stay.checkIn >= todayKey(), 'Check-in cannot be in the past')
    .refine((stay) => stay.checkOut > stay.checkIn, 'Check-out must be after check-in')
    .refine((stay) => countNights(stay.checkIn, stay.checkOut) <= MAX_NIGHTS, `A stay can be up to ${MAX_NIGHTS} nights`)
    .refine((stay) => stay.checkOut <= addDays(todayKey(), BOOKING_WINDOW_DAYS), 'These dates are too far ahead'),
  testPayment: z.object({ action: z.enum(['pay', 'cancel']) }),
  // A bad value in the address bar is ignored instead of showing an error page.
  roomSearch: z.object({
    location: z.string().trim().max(100).catch(''),
    guests: z.coerce.number().int().min(1).max(MAX_GUESTS).optional().catch(undefined),
    category: z.enum(ROOM_CATEGORIES).optional().catch(undefined),
    page: z.coerce.number().int().min(1).max(10000).catch(1),
  }),
}

/** Returns the cleaned value, or throws a 400 with the first problem. */
export function validate(schema, value) {
  const result = schema.safeParse(value)
  if (!result.success) throw new AppError(result.error.issues[0].message, 400)
  return result.data
}

/** An ID that cannot exist is treated like one that does not exist. */
export function validateId(id) {
  if (!schemas.objectId.safeParse(id).success) throw new AppError('Not found', 404)
  return id
}
