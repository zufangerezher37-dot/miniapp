const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  telegramId: { type: String, required: true, unique: true, index: true },
  phoneNumber: { type: String, required: true, unique: true },
  firstName: { type: String, required: true },
  lastName: { type: String, required: true },
  password: { type: String, required: true },
  vipTier: { type: Number, default: 0 }, // 0 = not activated, 1-12 = VIP tiers
  level: { type: Number, default: 1 },
  balanceETB: { type: Number, default: 0 },
  balanceCoin: { type: Number, default: 0 },
  invitedCount: { type: Number, default: 0 },
  totalEarnedETB: { type: Number, default: 0 },
  totalEarnedCoin: { type: Number, default: 0 },
  invitedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  invitedUsers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  isActive: { type: Boolean, default: false },
  isBlocked: { type: Boolean, default: false },
  isSacamUser: { type: Boolean, default: false },
  registrationDate: { type: Date, default: Date.now },
  lastLogin: { type: Date, default: Date.now },
  bankDetails: {
    accountName: String,
    bankName: String,
    accountNumber: String
  },
  socialMediaTasks: {
    telegram: { type: Boolean, default: false },
    tiktok: { type: Boolean, default: false },
    youtube: { type: Boolean, default: false }
  }
}, {
  timestamps: true
});

// Indexes for performance
userSchema.index({ phoneNumber: 1 });
userSchema.index({ isActive: 1 });
userSchema.index({ vipTier: 1 });
userSchema.index({ invitedCount: 1 });

module.exports = mongoose.model('User', userSchema);