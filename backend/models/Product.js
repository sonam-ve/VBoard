const mongoose = require('mongoose');

const ProductSchema = new mongoose.Schema({
  id: { type: String, unique: true, sparse: true },
  name: { type: String, required: true },
  desc: { type: String, default: '' },
  icon: { type: String, default: 'ti-apps' },
  st: { type: String, default: 'Active' },
  createdOn: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
}, { timestamps: false });

ProductSchema.pre('save', function(next) { this.updatedAt = new Date(); next(); });

module.exports = mongoose.model('Product', ProductSchema, 'products');
