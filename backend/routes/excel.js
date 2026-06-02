const router = require('express').Router();
const XLSX = require('xlsx');
const Member = require('../models/Member');
const Product = require('../models/Product');
const Task = require('../models/Task');
const Call = require('../models/Call');
const Leave = require('../models/Leave');
const bcrypt = require('bcryptjs');
const { requireAuth, requireAccess } = require('../middleware/auth');
const { syncExcel } = require('../sync');

const MODELS = { members: Member, products: Product, tasks: Task, calls: Call, leaves: Leave };

router.use(requireAuth);

// POST /api/excel/upload  body: { collection, rows: [...] }
router.post('/upload', requireAccess('Manager'), async (req, res) => {
  try {
    const { collection, rows } = req.body;
    const Model = MODELS[collection];
    if (!Model) return res.status(400).json({ error: `Unknown collection: ${collection}` });
    if (!Array.isArray(rows) || rows.length === 0) return res.status(400).json({ error: 'No rows provided' });

    const uploadedIds = [];
    const ops = [];
    for (const row of rows) {
      const doc = { ...row };
      if (!doc.id) doc.id = Date.now().toString() + Math.random().toString(36).slice(2, 6);
      if (doc.mid !== undefined) doc.mid = String(doc.mid).trim();
      if (doc.pid !== undefined) doc.pid = String(doc.pid).trim();
      if (typeof doc.comments === 'string') delete doc.comments;

      if (collection === 'members') {
        if (doc.password && doc.password.toString().trim() !== '') {
          if (!String(doc.password).startsWith('$2')) {
            doc.password = bcrypt.hashSync(String(doc.password).trim(), 10);
          }
        } else {
          const existingUser = await MODELS.members.findOne({ id: String(doc.id).trim() });
          if (existingUser) {
            delete doc.password;
          } else {
            doc.password = bcrypt.hashSync('Welcome@123', 10);
          }
        }
      }

      uploadedIds.push(String(doc.id).trim());
      ops.push({
        updateOne: {
          filter: { id: String(doc.id).trim() },
          update: { $set: doc },
          upsert: true
        }
      });
    }

    const result = await Model.bulkWrite(ops, { ordered: false });
    const delResult = await Model.deleteMany({ id: { $nin: uploadedIds } });
    syncExcel();
    res.json({
      success: true,
      inserted: result.upsertedCount,
      modified: result.modifiedCount,
      deleted: delResult.deletedCount,
      total: rows.length
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// GET /api/excel/download — all collections combined
router.get('/download', async (req, res) => {
  try {
    const wb = XLSX.utils.book_new();
    for (const [name, Model] of Object.entries(MODELS)) {
      const docs = await Model.find().lean();
      const rows = docs.map(doc => {
        const row = { ...doc };
        if (Array.isArray(row.comments)) {
          row.comments = row.comments.map(c => c.text || '').join('; ');
        }
        delete row.__v;
        delete row._id;
        if (name === 'members') row.password = '';
        return row;
      });
      const ws = XLSX.utils.json_to_sheet(rows);
      XLSX.utils.book_append_sheet(wb, ws, name);
    }
    const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="valuenable_export.xlsx"');
    res.send(buf);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// GET /api/excel/download/:collection
router.get('/download/:collection', async (req, res) => {
  try {
    const { collection } = req.params;
    const Model = MODELS[collection];
    if (!Model) return res.status(400).json({ error: `Unknown collection: ${collection}` });

    const docs = await Model.find().lean();
    const rows = docs.map(doc => {
      const row = { ...doc };
      if (Array.isArray(row.comments)) {
        row.comments = row.comments.map(c => c.text || '').join('; ');
      }
      delete row.__v;
      delete row._id;
      if (collection === 'members') row.password = '';
      return row;
    });

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, ws, collection);
    const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${collection}_export.xlsx"`);
    res.send(buf);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
