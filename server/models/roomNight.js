import mongoose from 'mongoose'

/**
 * One document per room per booked night. The unique index makes MongoDB itself
 * refuse a second booking of a night, even when two requests arrive together.
 */
const roomNightSchema = new mongoose.Schema({
  room: { type: mongoose.Schema.Types.ObjectId, ref: 'Room', required: true },
  night: { type: String, required: true },
  booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true, index: true },
  // Null once the booking is paid.
  expiresAt: { type: Date, default: null },
})

roomNightSchema.index({ room: 1, night: 1 }, { unique: true })
roomNightSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 })

export default mongoose.models.RoomNight || mongoose.model('RoomNight', roomNightSchema)
