const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('../models/User.model');
const AppError = require('../utils/AppError');
const logger = require('../utils/logger');

const ACCESS_SECRET = process.env.JWT_ACCESS_SECRET;
const REFRESH_SECRET = process.env.JWT_REFRESH_SECRET;
const ACCESS_EXPIRES = process.env.JWT_ACCESS_EXPIRES_IN || '15m';
const REFRESH_EXPIRES = process.env.JWT_REFRESH_EXPIRES_IN || '7d';

/**
 * Generate a signed access token (short-lived)
 */
const generateAccessToken = (payload) => {
  return jwt.sign(payload, ACCESS_SECRET, { expiresIn: ACCESS_EXPIRES });
};

/**
 * Generate a signed refresh token (long-lived) and hash it for DB storage
 */
const generateRefreshToken = (payload) => {
  const token = jwt.sign(payload, REFRESH_SECRET, { expiresIn: REFRESH_EXPIRES });
  const hash = crypto.createHash('sha256').update(token).digest('hex');
  return { token, hash };
};

/**
 * Verify an access token — throws AppError on failure
 */
const verifyAccessToken = (token) => {
  try {
    return jwt.verify(token, ACCESS_SECRET);
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      throw new AppError('Access token expired', 401, 'TOKEN_EXPIRED');
    }
    throw new AppError('Invalid access token', 401, 'TOKEN_INVALID');
  }
};

/**
 * Verify a refresh token and rotate it
 * Returns new tokens and updated user
 */
const rotateRefreshToken = async (oldRefreshToken) => {
  let decoded;
  try {
    decoded = jwt.verify(oldRefreshToken, REFRESH_SECRET);
  } catch (err) {
    throw new AppError('Invalid or expired refresh token', 401, 'REFRESH_TOKEN_INVALID');
  }

  const oldHash = crypto.createHash('sha256').update(oldRefreshToken).digest('hex');

  const user = await User.findOne({
    _id: decoded.id,
    refreshTokens: oldHash,
  }).select('+refreshTokens');

  if (!user) {
    // Possible token reuse — invalidate all tokens for this user (security measure)
    logger.warn(`Refresh token reuse detected for user ${decoded.id}. Invalidating all tokens.`);
    await User.findByIdAndUpdate(decoded.id, { $set: { refreshTokens: [] } });
    throw new AppError('Refresh token reuse detected. Please log in again.', 401, 'TOKEN_REUSE');
  }

  // Remove old hash, add new one
  const { token: newRefreshToken, hash: newHash } = generateRefreshToken({
    id: user._id,
    email: user.email,
    role: user.role,
  });

  user.refreshTokens = user.refreshTokens.filter((h) => h !== oldHash);
  user.refreshTokens.push(newHash);
  await user.save();

  const newAccessToken = generateAccessToken({
    id: user._id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
  });

  return { newAccessToken, newRefreshToken, user };
};

/**
 * Revoke a single refresh token (logout)
 */
const revokeRefreshToken = async (userId, refreshToken) => {
  const hash = crypto.createHash('sha256').update(refreshToken).digest('hex');
  await User.findByIdAndUpdate(userId, { $pull: { refreshTokens: hash } });
};

/**
 * Revoke ALL refresh tokens for a user (logout from all devices)
 */
const revokeAllRefreshTokens = async (userId) => {
  await User.findByIdAndUpdate(userId, { $set: { refreshTokens: [] } });
};

/**
 * Set httpOnly refresh token cookie on response
 */
const setRefreshCookie = (res, token, rememberMe = false) => {
  const maxAge = rememberMe
    ? 30 * 24 * 60 * 60 * 1000  // 30 days
    : 7 * 24 * 60 * 60 * 1000;   // 7 days

  res.cookie('refreshToken', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge,
    path: '/api/auth',
  });
};

/**
 * Clear the refresh token cookie
 */
const clearRefreshCookie = (res) => {
  res.cookie('refreshToken', '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 0,
    path: '/api/auth',
  });
};

module.exports = {
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  rotateRefreshToken,
  revokeRefreshToken,
  revokeAllRefreshTokens,
  setRefreshCookie,
  clearRefreshCookie,
};
