const jwt = require('jsonwebtoken');
const User = require('../models/User');

async function authenticate(req, res, next) {
  const [scheme, token] = (req.get('authorization') || '').split(' ');
  if (scheme !== 'Bearer' || !token) return res.status(401).json({ message: 'Sign in to continue.' });

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ['HS256'],
      issuer: 'gurusaathi-api',
      audience: 'gurusaathi-app',
    });
  } catch (error) {
    const expiredAt = error.expiredAt instanceof Date ? error.expiredAt.toISOString() : '';
    console.warn('JWT verification failed:', error.name, error.message, expiredAt);
    return res.status(401).json({ message: 'Your session is invalid or has expired.' });
  }

  const user = await User.findById(payload.sub);
  if (!user) {
    return res.status(401).json({ message: 'Your account record is missing. Restore the users collection from a MongoDB backup or create a new account.' });
  } 
  if (user.role !== payload.role) return res.status(401).json({ message: 'Your session is no longer valid.' });
  req.user = user;
  return next();
}

function allowRoles(...roles) {
  return (req, res, next) => roles.includes(req.user.role)
    ? next()
    : res.status(403).json({ message: 'You do not have permission to perform this action.' });
}

module.exports = { authenticate, allowRoles };