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
    const { comment, _editComment, _deleteComment, ...fields } = req.body;

    const current = await Task.findOne(q(req.params.id));
    if (!current) return res.status(404).json({ error: 'Not found' });

    const updateOps = { $set: { ...fields, updatedat: new Date() } };
    const arrayFilters = [];
    const pushes = [];

    if (fields.st && fields.st !== current.st) {
      const p = n => String(n).padStart(2, '0');
      const d = new Date();
      pushes.push({ text: `Status changed to ${fields.st}`, by: req.user.name, createdAt: d });
      if (fields.st === 'Done') {
        updateOps.$set.completedAt = `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
        updateOps.$set.completedBy = req.user.name;
      } else if (current.st === 'Done') {
        updateOps.$set.completedAt = '';
        updateOps.$set.completedBy = '';
      }
    } else if (fields.st === 'Done' && !current.completedAt) {
      const d = new Date();
      const p = n => String(n).padStart(2, '0');
      updateOps.$set.completedAt = `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
      updateOps.$set.completedBy = req.user.name;
    }

    if (comment && typeof comment === 'string' && comment.trim()) {
      pushes.push({ text: comment.trim(), by: req.user.name, createdAt: new Date() });
    }

    if (pushes.length) {
      updateOps.$push = updateOps.$push
        ? { comments: { $each: pushes } }
        : { comments: { $each: pushes } };
    }

    if (_editComment && _editComment.id && _editComment.text) {
      arrayFilters.push({ 'elem._id': _editComment.id });
      updateOps.$set['comments.$[elem].text'] = _editComment.text;
      updateOps.$set['comments.$[elem].createdAt'] = new Date();
    }

    if (_deleteComment) {
      updateOps.$pull = { comments: { _id: _deleteComment } };
    }

    if (updateOps.$set.pid) updateOps.$set.pid = String(updateOps.$set.pid).trim();
    if (updateOps.$set.mid) updateOps.$set.mid = String(updateOps.$set.mid).trim();

    const opts = { new: true };
    if (arrayFilters.length) opts.arrayFilters = arrayFilters;
    const doc = await Task.findOneAndUpdate(q(req.params.id), updateOps, opts);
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
