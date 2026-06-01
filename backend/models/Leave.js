const mongoose = require('mongoose');

const LeaveSchema = new mongoose.Schema({
  id: { type: String, unique: true, sparse: true },
  mid: { type: String, default: '' },
  type: { type: String, default: 'Casual' },
  from: { type: Date },
  to: { type: Date },
  days: { type: Number, default: 1 },
  st: { type: String, default: 'Pending' },
  createdon: { type: Date, default: Date.now },
  updatedat: { type: Date, default: Date.now }
}, { timestamps: false });

LeaveSchema.pre('save', function(next) { this.updatedat = new Date(); next(); });

module.exports = mongoose.model('Leave', LeaveSchema, 'leaves');
