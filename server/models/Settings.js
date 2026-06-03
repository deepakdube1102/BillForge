const mongoose = require('mongoose');

const SettingsSchema = new mongoose.Schema({
  businessName: {
    type: String,
    required: true,
    default: 'Vance & Partners'
  },
  businessEmail: {
    type: String,
    required: true,
    default: 'vance@sterling.com'
  },
  businessAddress: {
    type: String,
    required: true,
    default: 'Mayfair Chambers, Mayfair\nLondon, W1J 8AJ\nUnited Kingdom'
  },
  currency: {
    type: String,
    required: true,
    default: '$'
  },
  taxRate: {
    type: Number,
    required: true,
    default: 10
  },
  discountRate: {
    type: Number,
    required: true,
    default: 0
  },
  logoType: {
    type: String,
    required: true,
    default: 'text'
  },
  logoFile: {
    type: String,
    required: true,
    default: 'Logo.png'
  },
  isActive: {
    type: Boolean,
    default: true
  },
  userId: {
    type: String,
    required: [true, 'User ID is required'],
    unique: true,
    index: true
  }
});

module.exports = mongoose.model('Settings', SettingsSchema);
