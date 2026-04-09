const User = require('../models/User.model');
const {
  generateAccessToken, generateRefreshToken,
  rotateRefreshToken, revokeRefreshToken,
  revokeAllRefreshTokens, setRefreshCookie, clearRefreshCookie,
} = require('../services/token.service');
const AppError = require('../utils/AppError');
const logger = require('../utils/logger');
const crypto = require('crypto');

// ─── Signup ───────────────────────────────────────────────────────────────────
exports.signup = async (req, res, next) => {
  try {
    const { fullName, email, password } = req.body;

    const existing = await User.findOne({ email });
    if (existing) {
      throw new AppError('An account with this email already exists.', 409, 'DUPLICATE_EMAIL');
    }

    const passwordHash = await User.hashPassword(password);
    const user = await User.create({ fullName, email, passwordHash });

    const tokenPayload = { id: user._id, email: user.email, fullName: user.fullName, role: user.role };
    const accessToken = generateAccessToken(tokenPayload);
    const { token: refreshToken, hash } = generateRefreshToken(tokenPayload);

    user.refreshTokens = [hash];
    await user.save();

    setRefreshCookie(res, refreshToken);

    // Send welcome push notification (non-blocking)

    logger.info(`New user registered: ${email}`);

    res.status(201).json({
      success: true,
      message: 'Account created successfully.',
      accessToken,
      user: { id: user._id, fullName: user.fullName, email: user.email, role: user.role },
    });
  } catch (err) {
    next(err);
  }
};

// ─── Login ────────────────────────────────────────────────────────────────────
exports.login = async (req, res, next) => {
  try {
    const { email, password, rememberMe } = req.body;

    const user = await User.findOne({ email }).select('+passwordHash +refreshTokens');
    if (!user) {
      throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
    }

    // Account lock check
    if (user.isAccountLocked()) {
      const remaining = Math.ceil((user.lockUntil - Date.now()) / 60000);
      throw new AppError(
        `Account locked due to too many failed attempts. Try again in ${remaining} minute(s).`,
        423, 'ACCOUNT_LOCKED'
      );
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      await user.incrementLoginAttempts();
      const attemptsLeft = 5 - user.loginAttempts;
      throw new AppError(
        attemptsLeft > 0
          ? `Invalid email or password. ${attemptsLeft} attempt(s) remaining.`
          : 'Account locked due to too many failed attempts.',
        401, 'INVALID_CREDENTIALS'
      );
    }

    // Reset failed attempts on success
    await user.resetLoginAttempts();

    const tokenPayload = { id: user._id, email: user.email, fullName: user.fullName, role: user.role };
    const accessToken = generateAccessToken(tokenPayload);
    const { token: refreshToken, hash } = generateRefreshToken(tokenPayload);

    // Keep max 5 active sessions
    user.refreshTokens = [...(user.refreshTokens || []).slice(-4), hash];
    await user.save();

    setRefreshCookie(res, refreshToken, rememberMe);

    logger.info(`User logged in: ${email}`);

    res.status(200).json({
      success: true,
      message: 'Logged in successfully.',
      accessToken,
      user: { id: user._id, fullName: user.fullName, email: user.email, role: user.role },
    });
  } catch (err) {
    next(err);
  }
};

// ─── Refresh Token ────────────────────────────────────────────────────────────
exports.refresh = async (req, res, next) => {
  try {
    const oldRefreshToken = req.cookies?.refreshToken;
    if (!oldRefreshToken) {
      throw new AppError('No refresh token provided.', 401, 'NO_REFRESH_TOKEN');
    }

    const { newAccessToken, newRefreshToken, user } = await rotateRefreshToken(oldRefreshToken);
    setRefreshCookie(res, newRefreshToken);

    res.status(200).json({
      success: true,
      accessToken: newAccessToken,
      user: { id: user._id, fullName: user.fullName, email: user.email, role: user.role },
    });
  } catch (err) {
    clearRefreshCookie(res);
    next(err);
  }
};

// ─── Logout ───────────────────────────────────────────────────────────────────
exports.logout = async (req, res, next) => {
  try {
    const refreshToken = req.cookies?.refreshToken;
    if (refreshToken) {
      await revokeRefreshToken(req.user._id, refreshToken);
    }
    clearRefreshCookie(res);
    res.status(200).json({ success: true, message: 'Logged out successfully.' });
  } catch (err) {
    next(err);
  }
};

// ─── Logout All Devices ───────────────────────────────────────────────────────
exports.logoutAll = async (req, res, next) => {
  try {
    await revokeAllRefreshTokens(req.user._id);
    clearRefreshCookie(res);
    res.status(200).json({ success: true, message: 'Logged out from all devices.' });
  } catch (err) {
    next(err);
  }
};

// ─── Get Current User ─────────────────────────────────────────────────────────
exports.getMe = async (req, res, next) => {
  try {
    res.status(200).json({
      success: true,
      user: {
        id: req.user._id,
        fullName: req.user.fullName,
        email: req.user.email,
        role: req.user.role,
        createdAt: req.user.createdAt,
      },
    });
  } catch (err) {
    next(err);
  }
};
