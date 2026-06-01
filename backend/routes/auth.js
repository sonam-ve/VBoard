const router = require('express').Router();
const Member = require('../models/Member');
const { signToken, requireAuth, requireAccess } = require('../middleware/auth');

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password required' });

    const member = await Member.findOne({ email: email.toLowerCase().trim() });
    if (!member) return res.status(401).json({ error: 'Invalid credentials' });

    if (!member.password) return res.status(401).json({ error: 'Account not set up. Contact manager.' });

    if (!member.comparePassword(password)) return res.status(401).json({ error: 'Invalid credentials' });

    const token = signToken(member);
    res.json({ token, user: member.toJSON() });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// POST /api/auth/register — creates a new user (manager only)
router.post('/register', requireAuth, requireAccess('Manager'), async (req, res) => {
  try {
    const { name, email, password, access, role } = req.body;
    if (!name || !email || !password) return res.status(400).json({ error: 'Name, email, and password required' });

    const existing = await Member.findOne({ email: email.toLowerCase().trim() });
    if (existing) return res.status(400).json({ error: 'Email already registered' });

    const doc = new Member({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
      access: access || 'member',
      role: role || '',
      id: Date.now().toString(),
    });
    await doc.save();
    const token = signToken(doc);
    res.status(201).json({ token, user: doc.toJSON() });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

// GET /api/auth/me — returns current user from token
router.get('/me', async (req, res) => {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return res.status(401).json({ error: 'No token' });
  try {
    const jwt = require('jsonwebtoken');
    const JWT_SECRET = process.env.JWT_SECRET || 'valuenable_jwt_secret_change_in_prod';
    const decoded = jwt.verify(header.split(' ')[1], JWT_SECRET);
    const member = await Member.findOne({ email: decoded.email }).lean();
    if (!member) return res.status(401).json({ error: 'User not found' });
    delete member.password;
    res.json(member);
  } catch (e) {
    res.status(401).json({ error: 'Invalid token' });
  }
});

module.exports = router;
