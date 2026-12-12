import { isDemoEmail, isDemoEnabled } from '../config/demo.js';
import { databaseUnavailable, isDatabaseUnavailable } from '../config/database.js';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';

// Protect routes - verify JWT token
export const protect = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      // Reject single-purpose scoped tokens (e.g., assessment invites, OAuth state) from acting as auth sessions
      if (decoded.purpose || !decoded.id || Boolean(decoded.demo) !== isDemoEnabled()) {
        return res.status(401).json({ message: 'Not authorized, invalid session token scope' });
      }

      req.user = await User.findById(decoded.id).select('-password');

      if (!req.user || (!isDemoEnabled() && isDemoEmail(req.user.email))) {
        return res.status(401).json({ message: 'User not found' });
      }

      next();
    } catch (error) {
      if (isDatabaseUnavailable(error)) return databaseUnavailable(res);
      console.error('Auth middleware error:', error);
      return res.status(401).json({ 
        message: 'Not authorized, token failed',
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  } else {
    return res.status(401).json({ message: 'Not authorized, no token' });
  }
};

// Role-based authorization
export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        message: `User role '${req.user.role}' is not authorized to access this route`,
      });
    }
    next();
  };
};

