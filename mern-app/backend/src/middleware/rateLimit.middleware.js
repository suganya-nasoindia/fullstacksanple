const rateLimit = require('express-rate-limit');

const createLimiter = (windowMs, max, message, code) =>
  rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => {
      res.status(429).json({ success: false, code, message });
    },
  });

const globalRateLimiter = createLimiter(
  15 * 60 * 1000, 100,
  'Too many requests from this IP. Please try again in 15 minutes.',
  'RATE_LIMIT_GLOBAL'
);

const authRateLimiter = createLimiter(
  15 * 60 * 1000, 5,
  'Too many authentication attempts. Please try again in 15 minutes.',
  'RATE_LIMIT_AUTH'
);

const paymentRateLimiter = createLimiter(
  60 * 1000, 10,
  'Too many payment requests. Please slow down.',
  'RATE_LIMIT_PAYMENT'
);

module.exports = { globalRateLimiter, authRateLimiter, paymentRateLimiter };
