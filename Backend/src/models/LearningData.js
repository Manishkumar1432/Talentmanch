const mongoose = require('mongoose');

const availabilitySchema = new mongoose.Schema({
  days: { type: [String], default: [] },
  from: { type: String, default: '' },
  to: { type: String, default: '' },
}, { _id: false });

const addressSchema = new mongoose.Schema({
  town: { type: String, trim: true, maxlength: 100, default: '' },
  district: { type: String, trim: true, maxlength: 100, default: '' },
  state: { type: String, trim: true, maxlength: 100, default: '' },
  pincode: { type: String, trim: true, maxlength: 10, default: '' },
  landmark: { type: String, trim: true, maxlength: 160, default: '' },
}, { _id: false });

const learningDataSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  subject: { type: String, trim: true, maxlength: 100, default: '' },
  topics: { type: [String], default: [] },
  availability: { type: availabilitySchema, default: () => ({}) },
  minAmount: { type: Number, min: 50, max: 5000, default: null },
  maxAmount: { type: Number, min: 50, max: 5000, default: null },
  address: { type: addressSchema, default: () => ({}) },
}, { timestamps: true, versionKey: false, collection: 'Learning_Data' });

module.exports = mongoose.model('LearningData', learningDataSchema);
