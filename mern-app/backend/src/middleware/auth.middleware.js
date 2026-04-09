const { verifyAccessToken } = require('../services/token.service');
const User = require('../models/User.model');
const AppError = require('../utils/AppError');

/**
 * Protect — verifies JWT access token from Authorization header
 */
const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError('Unauthorized. Please log in.', 401, 'NO_TOKEN');
    }

    const token = authHeader.split(' ')[1];
    const decoded = verifyAccessToken(token);

    // Optionally confirm user still exists
    const user = await User.findById(decoded.id).select('-passwordHash -refreshTokens');
    if (!user) {
      throw new AppError('The user belonging to this token no longer exists.', 401, 'USER_NOT_FOUND');
    }

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
};

/**
 * Restrict to specific roles
 */
const restrictTo = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user?.role)) {
    return next(new AppError('You do not have permission to perform this action.', 403, 'FORBIDDEN'));
  }
  next();
};

module.exports = { protect, restrictTo };
