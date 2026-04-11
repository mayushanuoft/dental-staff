import pkg from 'jsonwebtoken';
const { verify: jwtVerify } = pkg;
import { SystemService } from '../services/system.js';

function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (token == null) {
    req.auth = null;
    return next();
  }

  jwtVerify(token, SystemService.get("secret_key"), (err, userData) => {
    if (err) {
      return res.status(401).json({ error: 'Invalid token' });
    }
    req.auth = userData;
    next();
  });
}

function requireRole(...roles) {
    return [
        authenticateToken,
        (req, res, next) => {
            if (!req.auth) {
                return res.status(401).json({ error: 'Authentication required'});
            }
            if (!roles.includes(req.auth.role.toLowerCase())) {
                return res.status(403).json({ error: 'Insufficient payload'});
            }
            next();
        }
    ]
}

export { authenticateToken, requireRole };
