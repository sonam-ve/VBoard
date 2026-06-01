const jwt = require('jsonwebtoken');
const Member = require('../models/Member');

const JWT_SECRET = process.env.JWT_SECRET || 'valuenable_jwt_secret_change_in_prod';

function signToken(member) {
  return jwt.sign(
    { id: member.id || String(member._id), email: member.email, access: member.access, name: member.name },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

async function requireAuth(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  try {
    const token = header.split(' ')[1];
    const decoded = jwt.verify(token, JWT_SECRET);
    const member = await Member.findOne({ email: decoded.email }).lean();
    if (!member) return res.status(401).json({ error: 'User not found' });
    req.user = member;
    req.access = member.access;
    next();
  } catch (e) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

function requireAccess(...roles) {
  return (req, res, next) => {
    if (!req.access || !roles.includes(req.access)) {
      return res.status(403).json({ error: `Requires one of: ${roles.join(', ')}` });
    }
    next();
  };
}

module.exports = { signToken, requireAuth, requireAccess };
