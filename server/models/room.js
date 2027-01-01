import mongoose from 'mongoose'

import { ROOM_CATEGORIES } from '../../lib/rules.js'

const reviewSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String, required: true },
})

const roomSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxLength: 100 },
  pricePerNight: { type: Number, required: true, min: 1 },
  description: { type: String, required: true },
  address: { type: String, required: true },
  guestCapacity: { type: Number, required: true },
  numOfBeds: { type: Number, required: true },
  category: { type: String, required: true, enum: ROOM_CATEGORIES },
  internet: { type: Boolean, default: false },
  meal: { type: Boolean, default: false },
  AC: { type: Boolean, default: false },
  roomCleaning: { type: Boolean, default: false },
  images: [
    {
      public_id: { type: String, required: true },
      url: { type: String, required: true },
    },
  ],
  reviews: [reviewSchema],
  ratings: { type: Number, default: 0 },
  numOfReviews: { type: Number, default: 0 },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  createdAt: { type: Date, default: Date.now },
})

roomSchema.methods.updateRating = function updateRating() {
  const total = this.reviews.reduce((sum, review) => sum + review.rating, 0)
  this.numOfReviews = this.reviews.length
  this.ratings = this.reviews.length > 0 ? total / this.reviews.length : 0
}

export default mongoose.models.Room || mongoose.model('Room', roomSchema)
