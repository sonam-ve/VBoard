const router = require('express').Router();
const Product = require('../models/Product');
const { requireAuth, requireAccess } = require('../middleware/auth');
const { syncExcel } = require('../sync');

router.use(requireAuth);

const isOid = id => /^[a-f\d]{24}$/i.test(id);
const q = id => ({ $or: [{ id: String(id) }, ...(isOid(id) ? [{ _id: id }] : [])] });

router.get('/', async (req, res) => {
  try { res.json(await Product.find().sort({ createdOn: 1 })); }
  catch (e) { res.status(500).json({ error: e.message }); }
});

router.get('/:id', async (req, res) => {
  try {
    const doc = await Product.findOne(q(req.params.id));
    if (!doc) return res.status(404).json({ error: 'Not found' });
    res.json(doc);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/', requireAccess('Manager'), async (req, res) => {
  try {
    const body = req.body;
    if (!body.id) body.id = Date.now().toString();
    const doc = new Product(body);
    await doc.save();
    syncExcel();
    res.status(201).json(doc);
  } catch (e) { res.status(400).json({ error: e.message }); }
});

router.put('/:id', requireAccess('Manager'), async (req, res) => {
  try {
    const doc = await Product.findOneAndUpdate(q(req.params.id), { ...req.body, updatedAt: new Date() }, { new: true });
    if (!doc) return res.status(404).json({ error: 'Not found' });
    syncExcel();
    res.json(doc);
  } catch (e) { res.status(400).json({ error: e.message }); }
});

router.delete('/:id', requireAccess('Manager'), async (req, res) => {
  try {
    const doc = await Product.findOneAndDelete(q(req.params.id));
    if (!doc) return res.status(404).json({ error: 'Not found' });
    syncExcel();
    res.json({ success: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;
