const router = require('express').Router();
const XLSX = require('xlsx');
const Member = require('../models/Member');
const Product = require('../models/Product');
const Task = require('../models/Task');
const Call = require('../models/Call');
const Leave = require('../models/Leave');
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

    const ops = rows.map(row => {
      const rowId = String(row.id || '').trim();
      const filter = rowId ? { id: rowId } : { _id: new (require('mongoose').Types.ObjectId)() };
      const doc = { ...row };
      if (!doc.id) doc.id = Date.now().toString() + Math.random().toString(36).slice(2, 6);
      if (doc.mid !== undefined) doc.mid = String(doc.mid).trim();
      if (doc.pid !== undefined) doc.pid = String(doc.pid).trim();
      return {
        updateOne: {
          filter: { id: String(doc.id).trim() },
          update: { $set: doc },
          upsert: true
        }
      };
    });

    const result = await Model.bulkWrite(ops, { ordered: false });
    syncExcel();
    res.json({
      success: true,
      inserted: result.upsertedCount,
      modified: result.modifiedCount,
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
        delete row.__v;
        delete row._id;
        delete row.password;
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
      delete row.__v;
      delete row._id;
      delete row.password;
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
