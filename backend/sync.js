const fs = require('fs');
const path = require('path');
const XLSX = require('xlsx');
const Member = require('./models/Member');
const Product = require('./models/Product');
const Task = require('./models/Task');
const Call = require('./models/Call');
const Leave = require('./models/Leave');

const XLSX_PATH = path.join(__dirname, 'valuenable.xlsx');

const SCHEMAS = {
  members: ['id', 'name', 'role', 'avc', 'email', 'access', 'createdon', 'updatedat'],
  products: ['id', 'name', 'desc', 'icon', 'st', 'createdOn', 'updatedAt'],
  tasks: ['id', 'title', 'type', 'pid', 'mid', 'prio', 'st', 'due', 'desc', 'comments', 'completedAt', 'completedBy', 'createdon', 'updatedat'],
  calls: ['id', 'client', 'purpose', 'type', 'date', 'time', 'dur', 'mid'],
  leaves: ['id', 'mid', 'type', 'from', 'to', 'days', 'st', 'createdon', 'updatedat'],
};

const MODELS = { members: Member, products: Product, tasks: Task, calls: Call, leaves: Leave };

async function syncExcel() {
  try {
    const wb = XLSX.utils.book_new();
    for (const [name, Model] of Object.entries(MODELS)) {
      const docs = await Model.find().lean();
      const rows = docs.map(doc => {
        const row = {};
        for (const key of SCHEMAS[name]) {
          const val = doc[key];
          if (key === 'comments' && Array.isArray(val)) {
            row[key] = val.map(c => c.text || '').join('; ');
          } else {
            row[key] = val instanceof Date ? val.toISOString().slice(0, 10) : (val ?? '');
          }
        }
        return row;
      });
      const ws = XLSX.utils.json_to_sheet(rows);
      XLSX.utils.book_append_sheet(wb, ws, name);
    }
    XLSX.writeFile(wb, XLSX_PATH);
    console.log('📄 valuenable.xlsx synced');
  } catch (e) {
    console.error('❌ Excel sync error:', e.message);
  }
}

function initExcel() {
  if (fs.existsSync(XLSX_PATH)) {
    console.log('📄 valuenable.xlsx already exists');
    return;
  }
  const wb = XLSX.utils.book_new();
  for (const [name, headers] of Object.entries(SCHEMAS)) {
    const ws = XLSX.utils.json_to_sheet([]);
    XLSX.utils.sheet_add_aoa(ws, [headers]);
    XLSX.utils.book_append_sheet(wb, ws, name);
  }
  XLSX.writeFile(wb, XLSX_PATH);
  console.log('📄 valuenable.xlsx created with empty sheets');
}

module.exports = { initExcel, syncExcel };
