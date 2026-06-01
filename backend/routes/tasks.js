const router = require('express').Router();
const Task = require('../models/Task');
const { requireAuth } = require('../middleware/auth');
const { syncExcel } = require('../sync');

router.use(requireAuth);

const isOid = id => /^[a-f\d]{24}$/i.test(id);
const q = id => ({ $or: [{ id: String(id) }, ...(isOid(id) ? [{ _id: id }] : [])] });

router.get('/', async (req, res) => {
  try {
    const filter = {};
    if (req.query.pid) filter.pid = String(req.query.pid).trim();
    if (req.query.mid) filter.mid = String(req.query.mid).trim();
    res.json(await Task.find(filter).sort({ createdon: -1 }));
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.get('/:id', async (req, res) => {
  try {
    const doc = await Task.findOne(q(req.params.id));
    if (!doc) return res.status(404).json({ error: 'Not found' });
    res.json(doc);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/', async (req, res) => {
  try {
    const body = { ...req.body };
    if (!body.id) body.id = Date.now().toString();
    body.pid = String(body.pid || '').trim();
    body.mid = String(body.mid || '').trim();
    const doc = new Task(body);
    await doc.save();
    syncExcel();
    res.status(201).json(doc);
  } catch (e) { res.status(400).json({ error: e.message }); }
});

router.put('/:id', async (req, res) => {
  try {
    const body = { ...req.body, updatedat: new Date() };
    if (body.pid) body.pid = String(body.pid).trim();
    if (body.mid) body.mid = String(body.mid).trim();
    const doc = await Task.findOneAndUpdate(q(req.params.id), body, { new: true });
    if (!doc) return res.status(404).json({ error: 'Not found' });
    syncExcel();
    res.json(doc);
  } catch (e) { res.status(400).json({ error: e.message }); }
});

router.delete('/:id', async (req, res) => {
  try {
    const doc = await Task.findOneAndDelete(q(req.params.id));
    if (!doc) return res.status(404).json({ error: 'Not found' });
    syncExcel();
    res.json({ success: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;
