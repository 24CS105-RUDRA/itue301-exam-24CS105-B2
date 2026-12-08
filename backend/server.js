require('dotenv').config();
const express = require('express');
const cors = require('cors');
require('./listeners/notificationListener');
const app = express();
app.use(require('./middleware/requestLogger'));
app.use(express.json());
app.use(cors());
app.use('/api/v1', require('./routes'));
app.use((req, res) => res.status(404).json({ success: false, message: 'Route not found' }));
app.use((err, req, res, next) => {
  if (err.name === 'ValidationError') return res.status(400).json({ success: false, message: 'Validation failed', errors: Object.values(err.errors).map(e => e.message) });
  if (err.code === 11000) return res.status(409).json({ success: false, message: 'A record with this value already exists' });
  if (err.name === 'CastError') return res.status(400).json({ success: false, message: 'Invalid record id' });
  console.error(err.message);
  res.status(500).json({ success: false, message: 'Internal server error' });
});
const PORT = process.env.PORT || 5000;
require('mongoose').connect(process.env.MONGO_URI).then(() => app.listen(PORT, () => console.log(`SwiftParcel API listening on ${PORT}`))).catch(err => { console.error('MongoDB connection failed:', err.message); process.exit(1); });
