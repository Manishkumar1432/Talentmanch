const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  from: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  to: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  text: { type: String, trim: true, maxlength: 2000, required: true },
}, { timestamps: true, versionKey: false });

messageSchema.index({ from: 1, to: 1, createdAt: 1 });

module.exports = mongoose.model('Message', messageSchema);
