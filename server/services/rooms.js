import { AppError } from '../errors.js'
import { deleteImages, saveImages } from '../images.js'
import Room from '../models/room.js'
import { schemas, validate, validateId } from '../validation.js'
import { hasUpcomingBookings } from './bookings.js'

const ROOMS_PER_PAGE = 6
const CARD_FIELDS = 'name pricePerNight address category guestCapacity images ratings numOfReviews'

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

export async function searchRooms(query) {
  const { location, guests, category, page } = validate(schemas.roomSearch, query)
  const filter = {}
  if (location) filter.address = { $regex: escapeRegex(location), $options: 'i' }
  if (guests) filter.guestCapacity = { $gte: guests }
  if (category) filter.category = category

  const [rooms, total] = await Promise.all([
    Room.find(filter)
      .select(CARD_FIELDS)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * ROOMS_PER_PAGE)
      .limit(ROOMS_PER_PAGE)
      .lean(),
    Room.countDocuments(filter),
  ])
  return { rooms, total, page, pageCount: Math.ceil(total / ROOMS_PER_PAGE) }
}

export const listRooms = () =>
  Room.find().select('name pricePerNight category numOfReviews').sort({ createdAt: -1 }).lean()

export async function getRoom(id) {
  const room = await Room.findById(validateId(id))
  if (!room) throw new AppError('Room not found', 404)
  return room
}

export async function createRoom(input, adminId) {
  const { images, ...fields } = validate(schemas.newRoom, input)
  return Room.create({ ...fields, images: await saveImages(images, 'rooms'), user: adminId })
}

export async function updateRoom(id, input) {
  const { images, ...fields } = validate(schemas.updateRoom, input)
  const room = await getRoom(id)
  room.set(fields)

  const oldImages = images ? room.toObject().images : []
  if (images) room.images = await saveImages(images, 'rooms')
  await room.save()
  await deleteImages(oldImages)
}

export async function deleteRoom(id) {
  const room = await getRoom(id)
  if (await hasUpcomingBookings({ room: room._id })) {
    throw new AppError('This room has upcoming bookings. Delete those first.', 409)
  }
  await room.deleteOne()
  await deleteImages(room.images)
}
