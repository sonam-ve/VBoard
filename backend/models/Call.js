const mongoose = require('mongoose');

const CallSchema = new mongoose.Schema({
  id: { type: String, unique: true, sparse: true },
  client: { type: String, required: true },
  purpose: { type: String, default: '' },
  type: { type: String, default: 'Query' },
  date: { type: Date },
  time: { type: String, default: '' },
  dur: { type: String, default: '30' },
  mid: { type: String, default: '' }
}, { timestamps: false });

module.exports = mongoose.model('Call', CallSchema, 'calls');
