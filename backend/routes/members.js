const router = require('express').Router();
const bcrypt = require('bcryptjs');
const Member = require('../models/Member');
const { requireAuth, requireAccess } = require('../middleware/auth');
const { syncExcel } = require('../sync');

router.use(requireAuth);

router.get('/', async (req, res) => {
  try {
    const data = await Member.find().sort({ createdon: 1 });
    res.json(data);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.get('/:id', async (req, res) => {
  try {
    const doc = await Member.findOne({ $or: [{ id: req.params.id }, { _id: req.params.id.match(/^[a-f\d]{24}$/i) ? req.params.id : null }] });
    if (!doc) return res.status(404).json({ error: 'Not found' });
    res.json(doc);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/', requireAccess('Manager'), async (req, res) => {
  try {
    const body = { ...req.body };
    if (!body.id) body.id = Date.now().toString();
    if (body.email) body.email = body.email.toLowerCase().trim();
    if (body.password) {
      const salt = await bcrypt.genSalt(10);
      body.password = await bcrypt.hash(body.password, salt);
    }
    const doc = new Member(body);
    await doc.save();
    syncExcel();
    res.status(201).json(doc);
  } catch (e) { res.status(400).json({ error: e.message }); }
});

router.put('/:id', requireAccess('Manager'), async (req, res) => {
  try {
    const update = { ...req.body, updatedat: new Date() };
    if (update.email) update.email = update.email.toLowerCase().trim();
    if (update.password) {
      const salt = await bcrypt.genSalt(10);
      update.password = await bcrypt.hash(update.password, salt);
    }
    const doc = await Member.findOneAndUpdate(
      { $or: [{ id: req.params.id }, { _id: req.params.id.match(/^[a-f\d]{24}$/i) ? req.params.id : undefined }] },
      update,
      { new: true, runValidators: true }
    );
    if (!doc) return res.status(404).json({ error: 'Not found' });
    syncExcel();
    res.json(doc);
  } catch (e) { res.status(400).json({ error: e.message }); }
});

router.delete('/:id', requireAccess('Manager'), async (req, res) => {
  try {
    const doc = await Member.findOneAndDelete(
      { $or: [{ id: req.params.id }, { _id: req.params.id.match(/^[a-f\d]{24}$/i) ? req.params.id : undefined }] }
    );
    if (!doc) return res.status(404).json({ error: 'Not found' });
    syncExcel();
    res.json({ success: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;
