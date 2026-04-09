const logger = require('../utils/logger');

// ─── Mongoose / JWT error normalizers ────────────────────────────────────────

const handleCastError = (err) => ({
  statusCode: 400, code: 'INVALID_ID',
  message: `Invalid value for field: ${err.path}`,
});

const handleDuplicateKey = (err) => {
  const field = Object.keys(err.keyValue || {})[0] || 'field';
  const value = err.keyValue?.[field];
  return {
    statusCode: 409, code: 'DUPLICATE_FIELD',
    message: `An account with this ${field} (${value}) already exists.`,
  };
};

const handleValidationError = (err) => ({
  statusCode: 400, code: 'VALIDATION_ERROR',
  message: Object.values(err.errors).map((e) => e.message).join('; '),
});

const handleJWTError = () => ({
  statusCode: 401, code: 'TOKEN_INVALID',
  message: 'Invalid token. Please log in again.',
});

const handleJWTExpiredError = () => ({
  statusCode: 401, code: 'TOKEN_EXPIRED',
  message: 'Your session has expired. Please log in again.',
});

// ─── Global error handler ─────────────────────────────────────────────────────

const globalErrorHandler = (err, req, res, next) => {
  let { statusCode = 500, message, code = 'INTERNAL_ERROR' } = err;

  // Normalise known error types
  if (err.name === 'CastError')           ({ statusCode, code, message } = handleCastError(err));
  if (err.code === 11000)                  ({ statusCode, code, message } = handleDuplicateKey(err));
  if (err.name === 'ValidationError')     ({ statusCode, code, message } = handleValidationError(err));
  if (err.name === 'JsonWebTokenError')   ({ statusCode, code, message } = handleJWTError());
  if (err.name === 'TokenExpiredError')   ({ statusCode, code, message } = handleJWTExpiredError());

  // Log server errors
  if (statusCode >= 500) {
    logger.error({
      message: err.message,
      stack: err.stack,
      url: req.originalUrl,
      method: req.method,
      ip: req.ip,
    });
  } else {
    logger.warn({ code, message, url: req.originalUrl, method: req.method });
  }

  res.status(statusCode).json({
    success: false,
    code,
    message: statusCode >= 500 && process.env.NODE_ENV === 'production'
      ? 'Something went wrong. Please try again later.'
      : message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
};

// ─── 404 handler ──────────────────────────────────────────────────────────────

const notFound = (req, res) => {
  res.status(404).json({
    success: false,
    code: 'NOT_FOUND',
    message: `Route ${req.method} ${req.originalUrl} not found.`,
  });
};

module.exports = { globalErrorHandler, notFound };
