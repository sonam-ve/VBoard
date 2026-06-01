const router = require('express').Router();
const Leave = require('../models/Leave');
const { requireAuth, requireAccess } = require('../middleware/auth');
const { syncExcel } = require('../sync');

router.use(requireAuth);

const isOid = id => /^[a-f\d]{24}$/i.test(id);
const q = id => ({ $or: [{ id: String(id) }, ...(isOid(id) ? [{ _id: id }] : [])] });

router.get('/', async (req, res) => {
  try { res.json(await Leave.find().sort({ createdon: -1 })); }
  catch (e) { res.status(500).json({ error: e.message }); }
});

router.get('/:id', async (req, res) => {
  try {
    const doc = await Leave.findOne(q(req.params.id));
    if (!doc) return res.status(404).json({ error: 'Not found' });
    res.json(doc);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/', async (req, res) => {
  try {
    const body = { ...req.body };
    if (!body.id) body.id = Date.now().toString();
    body.mid = String(body.mid || '').trim();
    const doc = new Leave(body);
    await doc.save();
    syncExcel();
    res.status(201).json(doc);
  } catch (e) { res.status(400).json({ error: e.message }); }
});

router.put('/:id', requireAccess('Manager'), async (req, res) => {
  try {
    const body = { ...req.body, updatedat: new Date() };
    if (body.mid) body.mid = String(body.mid).trim();
    const doc = await Leave.findOneAndUpdate(q(req.params.id), body, { new: true });
    if (!doc) return res.status(404).json({ error: 'Not found' });
    syncExcel();
    res.json(doc);
  } catch (e) { res.status(400).json({ error: e.message }); }
});

router.delete('/:id', requireAccess('Manager'), async (req, res) => {
  try {
    const doc = await Leave.findOneAndDelete(q(req.params.id));
    if (!doc) return res.status(404).json({ error: 'Not found' });
    syncExcel();
    res.json({ success: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;
