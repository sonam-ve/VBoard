require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');

const app = express();

app.use(cors({ origin: '*' }));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Serve static frontend
const DIST = path.join(__dirname, 'public');
app.use(express.static(DIST));

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/members', require('./routes/members'));
app.use('/api/products', require('./routes/products'));
app.use('/api/tasks', require('./routes/tasks'));
app.use('/api/calls', require('./routes/calls'));
app.use('/api/leaves', require('./routes/leaves'));
app.use('/api/excel', require('./routes/excel'));

const { initExcel, syncExcel } = require('./sync');
app.syncExcel = syncExcel;
initExcel();

// Health check
app.get('/api/health', (req, res) => res.json({ status: 'ok', time: new Date() }));

// SPA fallback — must come after API routes
app.get('*', (req, res) => res.sendFile(path.join(DIST, 'index.html')));

const MONGO_URI = process.env.MONGO_URI || 'mongodb+srv://sde1_db_user:XRUGAxGdFLVpcRZC@cluster0.ujeuvpf.mongodb.net/valuenable_new?retryWrites=true&w=majority';

mongoose.connect(MONGO_URI)
  .then(async () => {
    console.log('✅ MongoDB Atlas connected');
    // Seed default manager if none exists
    const Member = require('./models/Member');
    const managerExists = await Member.findOne({ access: 'Manager' });
    if (!managerExists) {
      await new Member({
        name: 'Manager',
        email: 'manager@valuenable.com',
        password: 'manager123',
        access: 'Manager',
        role: 'Manager',
        id: Date.now().toString(),
      }).save();
      console.log('🔑 Default manager created: manager@valuenable.com / manager123');
    }
    const PORT = process.env.PORT || 5000;
    app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
  })
  .catch(err => {
    console.error('❌ MongoDB connection error:', err.message);
    process.exit(1);
  });
