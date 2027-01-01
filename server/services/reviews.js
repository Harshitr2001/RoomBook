import { AppError } from '../errors.js'
import { schemas, validate, validateId } from '../validation.js'
import { hasPaidBooking } from './bookings.js'
import { getRoom } from './rooms.js'

/** Adds the user's review, or replaces the one they wrote earlier. */
export async function saveReview(roomId, user, input) {
  const { rating, comment } = validate(schemas.review, input)
  const room = await getRoom(roomId)
  if (!(await hasPaidBooking(room._id, user.id))) {
    throw new AppError('You can review a room after booking it', 403)
  }

  const existing = room.reviews.find((review) => review.user.equals(user.id))
  if (existing) existing.set({ rating, comment, name: user.name })
  else room.reviews.push({ user: user.id, name: user.name, rating, comment })

  room.updateRating()
  await room.save()
}

export async function deleteReview(roomId, reviewId) {
  const room = await getRoom(roomId)
  const review = room.reviews.id(validateId(reviewId))
  if (!review) throw new AppError('Review not found', 404)

  review.deleteOne()
  room.updateRating()
  await room.save()
}
