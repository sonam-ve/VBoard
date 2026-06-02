const mongoose = require('mongoose');

const TaskSchema = new mongoose.Schema({
  id: { type: String, unique: true, sparse: true },
  title: { type: String, required: true },
  type: { type: String, default: 'Task' },
  pid: { type: String, default: '' },
  mid: { type: String, default: '' },
  prio: { type: String, default: 'Med' },
  st: { type: String, default: 'Todo' },
  due: { type: Date },
  desc: { type: String, default: '' },
  comments: [{ text: String, by: String, createdAt: { type: Date, default: Date.now } }],
  completedAt: { type: String, default: '' },
  completedBy: { type: String, default: '' },
  createdon: { type: Date, default: Date.now },
  updatedat: { type: Date, default: Date.now }
}, { timestamps: false });

TaskSchema.pre('save', function(next) { this.updatedat = new Date(); next(); });

module.exports = mongoose.model('Task', TaskSchema, 'tasks');
