const router = require('express').Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const NodeCache = require('node-cache');
const { Customer, Hub, Parcel } = require('./models');
const { authGuard, authorize } = require('./middleware/auth');
const validateParcel = require('./middleware/validateParcel');
const events = require('./events/parcelEvents');
const cache = new NodeCache({ stdTTL: 60 });
const wrap = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

router.post('/auth/register', wrap(async (req, res) => {
  const { name, email, password, phone } = req.body;
  if (!name || !email || !password) return res.status(400).json({ success: false, message: 'Name, email and password are required' });
  const customer = await Customer.create({ name, email, password: await bcrypt.hash(password, 10), phone, role: 'customer' });
  res.status(201).json({ success: true, customer: { id: customer.id, name: customer.name, email: customer.email, role: customer.role } });
}));
router.post('/auth/login', wrap(async (req, res) => {
  const customer = await Customer.findOne({ email: req.body.email }).select('+password');
  if (!customer || !(await bcrypt.compare(req.body.password || '', customer.password))) return res.status(401).json({ success: false, message: 'Email or password is incorrect' });
  const token = jwt.sign({ id: customer.id, role: customer.role }, process.env.JWT_SECRET, { expiresIn: '1h' });
  res.json({ success: true, token, customer: { id: customer.id, name: customer.name, email: customer.email, role: customer.role } });
}));
router.get('/hubs', wrap(async (req, res) => {
  const cached = cache.get('hubs:all');
  res.set('X-Cache', cached ? 'HIT' : 'MISS');
  const hubs = cached || await Hub.find().sort({ city: 1 });
  if (!cached) cache.set('hubs:all', hubs);
  res.json({ success: true, hubs });
}));
router.patch('/hubs/:id', authGuard, authorize('agent'), wrap(async (req, res) => {
  const hub = await Hub.findById(req.params.id);
  if (!hub) return res.status(404).json({ success: false, message: 'Hub not found' });
  hub.isOperational = !hub.isOperational;
  await hub.save(); cache.del('hubs:all');
  res.json({ success: true, hub });
}));
router.post('/parcels', authGuard, authorize('customer'), validateParcel, wrap(async (req, res) => {
  const { originHubId, destinationCity, weightKg, serviceType } = req.body;
  const hub = await Hub.findById(originHubId);
  if (!hub || !hub.isOperational) return res.status(400).json({ success: false, message: 'Origin hub does not exist or is not operational' });
  const customer = await Customer.findById(req.user.id);
  const charge = Math.round((50 + 20 * weightKg) * (serviceType === 'express' ? 1.5 : 1));
  const parcel = await Parcel.create({ trackingId: `SP${Date.now()}${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`, customerId: req.user.id, originHubId, destinationCity: destinationCity.trim(), weightKg, serviceType, charge });
  events.emit('parcel-booked', { trackingId: parcel.trackingId, destinationCity, email: customer.email });
  res.status(201).json({ success: true, parcel });
}));
router.get('/parcels/my', authGuard, authorize('customer'), wrap(async (req, res) => {
  const parcels = await Parcel.find({ customerId: req.user.id }).populate('originHubId', 'name city').sort({ createdAt: -1 });
  res.json({ success: true, parcels });
}));
router.patch('/parcels/:id/cancel', authGuard, wrap(async (req, res) => {
  const parcel = await Parcel.findById(req.params.id);
  if (!parcel) return res.status(404).json({ success: false, message: 'Parcel not found' });
  if (String(parcel.customerId) !== req.user.id) return res.status(403).json({ success: false, message: 'You do not own this parcel' });
  if (parcel.status !== 'booked') return res.status(400).json({ success: false, message: 'Only booked parcels can be cancelled' });
  parcel.status = 'cancelled'; await parcel.save(); res.json({ success: true, parcel });
}));
router.patch('/parcels/:id/status', authGuard, authorize('agent'), wrap(async (req, res) => {
  const parcel = await Parcel.findById(req.params.id);
  if (!parcel) return res.status(404).json({ success: false, message: 'Parcel not found' });
  const flow = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];
  const currentIndex = flow.indexOf(parcel.status);
  if (currentIndex < 0 || currentIndex >= flow.length - 1 || req.body.status !== flow[currentIndex + 1]) return res.status(400).json({ success: false, message: 'Status must move forward one step' });
  parcel.status = req.body.status; await parcel.save(); res.json({ success: true, parcel });
}));
module.exports = router;
