const jwt = require('jsonwebtoken');
exports.authGuard = (req, res, next) => {
  const token = req.headers.authorization?.startsWith('Bearer ') && req.headers.authorization.slice(7);
  if (!token) return res.status(401).json({ success: false, message: 'Authentication required' });
  try { const data = jwt.verify(token, process.env.JWT_SECRET); req.user = { id: data.id, role: data.role }; next(); }
  catch { return res.status(401).json({ success: false, message: 'Invalid or expired token' }); }
};
exports.authorize = (...roles) => (req, res, next) => roles.includes(req.user.role) ? next() : res.status(403).json({ success: false, message: 'Forbidden' });
