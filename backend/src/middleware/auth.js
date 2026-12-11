const jwt = require('jsonwebtoken');
const config = require('../config');
const { UnauthorizedError, ForbiddenError } = require('../errors');

/** Requires a valid "Authorization: Bearer <token>" header; sets req.user. */
function requireAuth(req, res, next) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) return next(new UnauthorizedError());

  try {
    const payload = jwt.verify(token, config.jwtSecret);
    req.user = { id: payload.sub, role: payload.role };
    return next();
  } catch {
    return next(new UnauthorizedError('Your session is invalid or has expired'));
  }
}

function requireAdmin(req, res, next) {
  if (req.user?.role !== 'admin') return next(new ForbiddenError('Admins only'));
  return next();
}

module.exports = { requireAuth, requireAdmin };
