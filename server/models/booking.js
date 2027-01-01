import mongoose from 'mongoose'

const DAY_SECONDS = 24 * 60 * 60

const bookingSchema = new mongoose.Schema({
  room: { type: mongoose.Schema.Types.ObjectId, ref: 'Room', required: true, index: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  checkInDate: { type: Date, required: true },
  checkOutDate: { type: Date, required: true },
  // Number of nights.
  daysOfStay: { type: Number, required: true },
  // The price fixed by the server when the booking was started.
  amountPaid: { type: Number, required: true },
  paymentInfo: {
    // The checkout session while the payment is pending, then the payment itself.
    id: String,
    status: { type: String, required: true },
  },
  paidAt: Date,
  // Only set while the payment is pending.
  holdExpiresAt: Date,
  createdAt: { type: Date, default: Date.now },
})

// Unpaid bookings are kept for a week, longer than Stripe retries a webhook.
bookingSchema.index({ holdExpiresAt: 1 }, { expireAfterSeconds: 7 * DAY_SECONDS })

/** Filter for bookings that block a room: paid, or unpaid with the hold still running. */
bookingSchema.statics.activeFilter = () => ({
  $or: [{ 'paymentInfo.status': { $ne: 'pending' } }, { holdExpiresAt: { $gt: new Date() } }],
})

export default mongoose.models.Booking || mongoose.model('Booking', bookingSchema)
