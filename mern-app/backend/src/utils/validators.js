const Joi = require('joi');

const passwordRules = Joi.string()
  .min(8)
  .max(128)
  .pattern(/[A-Z]/, 'uppercase')
  .pattern(/[0-9]/, 'number')
  .pattern(/[^A-Za-z0-9]/, 'special character')
  .messages({
    'string.min': 'Password must be at least 8 characters',
    'string.pattern.name': 'Password must contain at least one {#name}',
  });

const signupSchema = Joi.object({
  fullName: Joi.string().min(2).max(100).trim().required().messages({
    'string.min': 'Name must be at least 2 characters',
    'any.required': 'Full name is required',
  }),
  email: Joi.string().email().lowercase().trim().required().messages({
    'string.email': 'Please enter a valid email address',
    'any.required': 'Email is required',
  }),
  password: passwordRules.required(),
  confirmPassword: Joi.string().valid(Joi.ref('password')).required().messages({
    'any.only': 'Passwords do not match',
    'any.required': 'Please confirm your password',
  }),
});

const loginSchema = Joi.object({
  email: Joi.string().email().lowercase().trim().required().messages({
    'string.email': 'Please enter a valid email address',
    'any.required': 'Email is required',
  }),
  password: Joi.string().required().messages({
    'any.required': 'Password is required',
  }),
  rememberMe: Joi.boolean().default(false),
});

const createOrderSchema = Joi.object({
  amount: Joi.number().integer().min(100).required().messages({
    'number.min': 'Minimum amount is ₹1 (100 paise)',
    'any.required': 'Amount is required',
  }),
  currency: Joi.string().uppercase().length(3).default('INR'),
  description: Joi.string().max(255).allow('').default(''),
});

const verifyPaymentSchema = Joi.object({
  razorpay_order_id: Joi.string().required(),
  razorpay_payment_id: Joi.string().required(),
  razorpay_signature: Joi.string().required(),
});

const pushSubscribeSchema = Joi.object({
  endpoint: Joi.string().uri().required(),
  keys: Joi.object({
    p256dh: Joi.string().required(),
    auth: Joi.string().required(),
  }).required(),
});

/**
 * Middleware factory — validates req.body against a Joi schema
 */
const validate = (schema) => (req, res, next) => {
  const { error, value } = schema.validate(req.body, {
    abortEarly: false,
    stripUnknown: true,
  });

  if (error) {
    const messages = error.details.map((d) => d.message).join('; ');
    return res.status(400).json({
      success: false,
      code: 'VALIDATION_ERROR',
      message: messages,
      errors: error.details.map((d) => ({
        field: d.context?.key,
        message: d.message,
      })),
    });
  }

  req.body = value;
  next();
};

module.exports = {
  validate,
  signupSchema,
  loginSchema,
  createOrderSchema,
  verifyPaymentSchema,
  pushSubscribeSchema,
};
