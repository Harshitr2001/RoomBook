import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxLength: 50 },
  email: { type: String, required: true, unique: true, trim: true },
  // A new address waits here until its owner opens the link we sent to it.
  pendingEmail: { type: String, select: false },
  password: { type: String, required: true, select: false },
  passwordChangedAt: { type: Date },
  avatar: {
    public_id: String,
    url: String,
  },
  role: { type: String, enum: ['user', 'admin'], default: 'user' },
  verified: { type: Boolean, default: false },
  verifyUserToken: { type: String, select: false },
  verifyUserExpire: { type: Date, select: false },
  resetPasswordToken: { type: String, select: false },
  resetPasswordExpire: { type: Date, select: false },
  createdAt: { type: Date, default: Date.now },
})

userSchema.pre('save', async function hashPassword() {
  if (!this.isModified('password')) return
  this.password = await bcrypt.hash(this.password, 10)
  if (!this.isNew) this.passwordChangedAt = new Date()
})

userSchema.methods.comparePassword = function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.password)
}

/** Case-insensitive, because older accounts may have been saved with capital letters. */
userSchema.statics.findByEmail = function findByEmail(email) {
  return this.findOne({ email }).collation({ locale: 'en', strength: 2 })
}

export default mongoose.models.User || mongoose.model('User', userSchema)
