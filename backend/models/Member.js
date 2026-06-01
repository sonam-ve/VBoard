const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const MemberSchema = new mongoose.Schema({
  id: { type: String, unique: true, sparse: true },
  name: { type: String, required: true },
  role: { type: String, default: '' },
  avc: { type: String, default: '0' },
  email: { type: String, default: '' },
  password: { type: String, default: '' },
  access: { type: String, enum: ['Manager', 'Member'], default: 'Member' },
  createdon: { type: Date, default: Date.now },
  updatedat: { type: Date, default: Date.now }
}, { timestamps: false });

MemberSchema.pre('save', function(next) {
  this.updatedat = new Date();
  if (this.isModified('password') && this.password && !this.password.startsWith('$2')) {
    this.password = bcrypt.hashSync(this.password, 10);
  }
  next();
});

MemberSchema.methods.comparePassword = function(candidate) {
  return bcrypt.compareSync(candidate, this.password);
};

MemberSchema.methods.toJSON = function() {
  const obj = this.toObject();
  delete obj.password;
  return obj;
};

module.exports = mongoose.model('Member', MemberSchema, 'members');
