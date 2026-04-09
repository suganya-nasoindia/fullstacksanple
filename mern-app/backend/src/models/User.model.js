const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const pushSubscriptionSchema = new mongoose.Schema({
  endpoint: { type: String, required: true },
  keys: {
    p256dh: { type: String, required: true },
    auth:   { type: String, required: true },
  },
}, { _id: false });

const userSchema = new mongoose.Schema({
  fullName: {
    type: String,
    required: [true, 'Full name is required'],
    trim: true,
    minlength: [2, 'Name must be at least 2 characters'],
    maxlength: [100, 'Name cannot exceed 100 characters'],
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
  },
  passwordHash: {
    type: String,
    required: [true, 'Password is required'],
    select: false, // Never returned in queries by default
  },
  isLocked: { type: Boolean, default: false },
  loginAttempts: { type: Number, default: 0 },
  lockUntil: { type: Date, default: null },
  refreshTokens: { type: [String], default: [], select: false },
  pushSubscriptions: { type: [pushSubscriptionSchema], default: [] },
  role: { type: String, enum: ['user', 'admin'], default: 'user' },
}, {
  timestamps: true,
  toJSON: { virtuals: true },
});

// ─── Instance Methods ─────────────────────────────────────────────────────────

userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.passwordHash);
};

userSchema.methods.isAccountLocked = function () {
  if (!this.isLocked) return false;
  if (this.lockUntil && this.lockUntil < Date.now()) {
    // Lock expired
    return false;
  }
  return true;
};

userSchema.methods.incrementLoginAttempts = async function () {
  const MAX_ATTEMPTS = 5;
  const LOCK_DURATION_MS = 15 * 60 * 1000; // 15 minutes

  this.loginAttempts += 1;

  if (this.loginAttempts >= MAX_ATTEMPTS) {
    this.isLocked = true;
    this.lockUntil = new Date(Date.now() + LOCK_DURATION_MS);
  }

  return this.save();
};

userSchema.methods.resetLoginAttempts = async function () {
  this.loginAttempts = 0;
  this.isLocked = false;
  this.lockUntil = null;
  return this.save();
};

// ─── Static Methods ───────────────────────────────────────────────────────────

userSchema.statics.hashPassword = async (password) => {
  return bcrypt.hash(password, 12);
};

// ─── Indexes ──────────────────────────────────────────────────────────────────
userSchema.index({ email: 1 });

module.exports = mongoose.model('User', userSchema);
