require('dotenv').config();
const mongoose = require('mongoose');
const { Hub } = require('./models');
(async () => { await mongoose.connect(process.env.MONGO_URI); const hubs = [
  { name: 'Ahmedabad Central', city: 'Ahmedabad', pincode: '380001', isOperational: true },
  { name: 'Vadodara Hub', city: 'Vadodara', pincode: '390001', isOperational: true },
  { name: 'Surat Hub', city: 'Surat', pincode: '395003', isOperational: false }
];
for (const hub of hubs) await Hub.updateOne({ name: hub.name, city: hub.city }, { $setOnInsert: hub }, { upsert: true });
console.log('Seeded three hubs without deleting existing records (Surat is offline).'); await mongoose.disconnect(); })().catch(err => { console.error(err.message); process.exit(1); });
